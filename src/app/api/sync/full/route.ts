/**
 * POST /api/sync/full
 *
 * Nightly full-sync route: fetches ALL records from Zoho CRM and upserts them
 * into Supabase. Acts as a safety net for missed webhooks (timeouts, Zoho retry
 * exhaustion, deployment gaps).
 *
 * Designed to be called by a Vercel Cron job or a pg_cron Edge Function.
 *
 * Security: Bearer token in Authorization header must match CRON_SECRET.
 *
 * Flow:
 *   1. Auth check
 *   2. Validate Zoho credentials are configured
 *   3. Obtain a Zoho OAuth access token (refresh_token grant)
 *   4. Fetch + upsert all users (users must exist before deals reference them)
 *   5. Fetch + upsert all deals (with commission recalc per deal)
 *   6. Refresh leaderboard materialized view
 *   7. Return summary { ok, deals, users, duration_ms }
 *
 * Error contract: individual record failures are counted and logged but never
 * abort processing. The summary is returned even when some records fail.
 */

import { createClient } from "@supabase/supabase-js";
import { ZohoDealPayloadSchema, ZohoUserPayloadSchema } from "@/lib/zoho/schemas";
import { ZohoEnv } from "@/lib/env";
import { mapZohoDealToSupabase, mapStage } from "@/lib/zoho/mappers/deals";
import { mapZohoUserToSupabase } from "@/lib/zoho/mappers/users";
import { lookupUserByZohoId } from "@/lib/zoho/user-lookup";
import { logSync } from "@/lib/zoho/sync-log";
import { recalcCommissions } from "@/lib/commissions/recalc";

// ─── Constants ────────────────────────────────────────────────────────────────

/** Maximum pages fetched per module to cap runtime (50 × 200 = 10 000 records). */
const MAX_PAGES = 50;

/** Zoho CRM REST API base URL. */
const ZOHO_API_BASE = "https://www.zohoapis.com/crm/v3";

/** Zoho OAuth token endpoint. */
const ZOHO_TOKEN_URL = "https://accounts.zoho.com/oauth/v2/token";

/**
 * Deal fields requested from the Zoho CRM API.
 * Must match ZohoDealPayloadSchema fields — add here when the schema grows.
 */
const DEAL_FIELDS = [
  "id",
  "Deal_Name",
  "Stage",
  "Closing_Date",
  "Account_Name",
  "System_Size_kW",
  "Battery_Count",
  "Amount",           // maps to EPC_Value in our schema (zoho field is Amount)
  "Install_Date",
  "Permit_Number",
  "Permit_Status",
  "Utility",
  "Financing_Type",
  "Lead_Source",
  "Owner",
  "Sales_Assist",
  "Stage_Changed_At",
  "Contact_Name",
  "Street",
  "City",
].join(",");

// ─── Supabase service client ──────────────────────────────────────────────────

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

// ─── Zoho OAuth ───────────────────────────────────────────────────────────────

/**
 * Exchanges the stored refresh token for a short-lived access token.
 * Returns null if the request fails (caller handles the error).
 */
async function getZohoAccessToken(): Promise<string | null> {
  const params = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: process.env.ZOHO_CLIENT_ID ?? "",
    client_secret: process.env.ZOHO_CLIENT_SECRET ?? "",
    refresh_token: process.env.ZOHO_REFRESH_TOKEN ?? "",
  });

  const res = await fetch(`${ZOHO_TOKEN_URL}?${params.toString()}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });

  if (!res.ok) {
    console.error(
      `[sync/full] Zoho token refresh failed: ${res.status} ${res.statusText}`
    );
    return null;
  }

  const body = (await res.json()) as Record<string, unknown>;
  const token = body.access_token;

  if (typeof token !== "string" || !token) {
    console.error("[sync/full] Zoho token response missing access_token:", body);
    return null;
  }

  return token;
}

// ─── Zoho paginated fetch ─────────────────────────────────────────────────────

interface ZohoListResponse {
  data?: Array<Record<string, unknown>>;
  info?: {
    more_records?: boolean;
    page?: number;
    per_page?: number;
    count?: number;
  };
}

/**
 * Fetches all records from a Zoho CRM module using cursor-based pagination.
 * Stops when `info.more_records` is false or MAX_PAGES is reached.
 *
 * @param module      Zoho module name (e.g. "Deals", "users")
 * @param accessToken Short-lived OAuth access token
 * @param fields      Comma-separated field list (only for record modules)
 * @returns           Flat array of raw record objects from Zoho
 */
async function fetchAllFromZoho(
  module: string,
  accessToken: string,
  fields?: string
): Promise<Array<Record<string, unknown>>> {
  const records: Array<Record<string, unknown>> = [];
  let page = 1;
  let hasMore = true;

  while (hasMore && page <= MAX_PAGES) {
    const url = new URL(`${ZOHO_API_BASE}/${module}`);
    url.searchParams.set("per_page", "200");
    url.searchParams.set("page", String(page));
    if (fields) {
      url.searchParams.set("fields", fields);
    }

    const res = await fetch(url.toString(), {
      headers: { Authorization: `Zoho-oauthtoken ${accessToken}` },
    });

    if (res.status === 204) {
      // No content — module is empty or no more records
      break;
    }

    if (!res.ok) {
      console.error(
        `[sync/full] Zoho ${module} fetch failed on page ${page}: ` +
          `${res.status} ${res.statusText}`
      );
      break;
    }

    const body = (await res.json()) as ZohoListResponse;

    if (!Array.isArray(body.data) || body.data.length === 0) {
      break;
    }

    records.push(...body.data);

    hasMore = body.info?.more_records === true;
    page += 1;
  }

  if (page > MAX_PAGES) {
    console.warn(
      `[sync/full] Reached MAX_PAGES (${MAX_PAGES}) for module "${module}". ` +
        "Some records may have been skipped."
    );
  }

  return records;
}

// ─── Users sync ───────────────────────────────────────────────────────────────

interface SyncCounts {
  synced: number;
  errors: number;
}

/**
 * Upserts all users fetched from Zoho into the Supabase `users` table.
 * Users are synced before deals so foreign-key lookups succeed.
 */
async function syncUsers(
  rawUsers: Array<Record<string, unknown>>,
  supabase: ReturnType<typeof getServiceClient>
): Promise<SyncCounts> {
  let synced = 0;
  let errors = 0;

  for (const raw of rawUsers) {
    const parsed = ZohoUserPayloadSchema.safeParse(raw);

    if (!parsed.success) {
      errors += 1;
      await logSync({
        source: "zoho",
        entityType: "user",
        action: "update",
        payload: raw,
        status: "error",
        errorMessage: `User schema validation failed: ${parsed.error.message}`,
      });
      continue;
    }

    const zohoUser = parsed.data;

    try {
      const { data: existing } = await supabase
        .from("users")
        .select("id")
        .eq("zoho_id", zohoUser.id)
        .maybeSingle();

      const userRow = mapZohoUserToSupabase(zohoUser);

      const { error: upsertError } = await supabase
        .from("users")
        .upsert(userRow, { onConflict: "zoho_id" });

      if (upsertError) {
        throw new Error(`Supabase upsert failed: ${upsertError.message}`);
      }

      await logSync({
        source: "zoho",
        entityType: "user",
        zohoId: zohoUser.id,
        action: existing === null ? "create" : "update",
        status: "success",
      });

      synced += 1;
    } catch (err) {
      errors += 1;
      await logSync({
        source: "zoho",
        entityType: "user",
        zohoId: zohoUser.id,
        action: "update",
        payload: zohoUser,
        status: "error",
        errorMessage: String(err),
      });
    }
  }

  return { synced, errors };
}

// ─── Deals sync ───────────────────────────────────────────────────────────────

/**
 * Upserts all deals fetched from Zoho into the Supabase `deals` table.
 * Mirrors the webhook handler logic: resolves Owner/Sales_Assist FKs,
 * detects stage changes, and triggers commission recalculation per deal.
 */
async function syncDeals(
  rawDeals: Array<Record<string, unknown>>,
  supabase: ReturnType<typeof getServiceClient>
): Promise<SyncCounts> {
  let synced = 0;
  let errors = 0;

  for (const raw of rawDeals) {
    const parsed = ZohoDealPayloadSchema.safeParse(raw);

    if (!parsed.success) {
      errors += 1;
      await logSync({
        source: "zoho",
        entityType: "deal",
        action: "update",
        payload: raw,
        status: "error",
        errorMessage: `Deal schema validation failed: ${parsed.error.message}`,
      });
      continue;
    }

    const zohoDeal = parsed.data;

    try {
      // Resolve Owner → internal consultant_id
      const consultantId = zohoDeal.Owner?.id
        ? await lookupUserByZohoId(zohoDeal.Owner.id, supabase)
        : null;

      // Resolve Sales_Assist → internal sales_assist_id
      const salesAssistId = zohoDeal.Sales_Assist?.id
        ? await lookupUserByZohoId(zohoDeal.Sales_Assist.id, supabase)
        : null;

      // Detect stage change so we can set stage_changed_at correctly
      const { data: existing } = await supabase
        .from("deals")
        .select("stage")
        .eq("zoho_id", zohoDeal.id)
        .maybeSingle();

      const incomingStage = mapStage(zohoDeal.Stage);
      const stageChanged =
        existing === null || existing?.stage !== incomingStage;

      // Build the upsert payload using the shared mapper
      const dealRow = mapZohoDealToSupabase(
        zohoDeal,
        consultantId,
        salesAssistId,
        stageChanged
      );

      // Zoho is always source of truth — upsert on zoho_id
      const { error: upsertError } = await supabase
        .from("deals")
        .upsert(dealRow, { onConflict: "zoho_id" });

      if (upsertError) {
        throw new Error(`Supabase upsert failed: ${upsertError.message}`);
      }

      // Fetch the saved row to get the internal UUID for commission recalc
      const { data: savedDeal } = await supabase
        .from("deals")
        .select(
          "id, system_size_kw, battery_count, consultant_id, sales_assist_id, is_cancelled, stage, epc_value"
        )
        .eq("zoho_id", zohoDeal.id)
        .single();

      if (savedDeal?.system_size_kw !== null && savedDeal !== null) {
        await recalcCommissions(
          savedDeal.id as string,
          {
            systemSizeKw: savedDeal.system_size_kw as number | null,
            batteryCount: savedDeal.battery_count as number | null,
            consultantId: savedDeal.consultant_id as string | null,
            salesAssistId: savedDeal.sales_assist_id as string | null,
            isCancelled: savedDeal.is_cancelled as boolean,
            stage: savedDeal.stage as string,
            epcValue: savedDeal.epc_value as number | null,
          },
          supabase
        );
      }

      await logSync({
        source: "zoho",
        entityType: "deal",
        zohoId: zohoDeal.id,
        action: existing === null ? "create" : "update",
        status: "success",
      });

      synced += 1;
    } catch (err) {
      errors += 1;
      await logSync({
        source: "zoho",
        entityType: "deal",
        zohoId: zohoDeal.id,
        action: "update",
        payload: zohoDeal,
        status: "error",
        errorMessage: String(err),
      });
    }
  }

  return { synced, errors };
}

// ─── POST handler ─────────────────────────────────────────────────────────────

export async function POST(request: Request): Promise<Response> {
  const startMs = Date.now();

  // ── 1. Authenticate the cron caller ────────────────────────────────────────
  const authHeader = request.headers.get("Authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    console.error("[sync/full] CRON_SECRET env var is not set");
    return Response.json(
      { error: "Server misconfiguration", code: "MISSING_SECRET" },
      { status: 500 }
    );
  }

  if (authHeader !== `Bearer ${cronSecret}`) {
    return Response.json(
      { error: "Unauthorized", code: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  // ── 2. Guard: require Zoho credentials before attempting any network calls ──
  if (!ZohoEnv.isConfigured()) {
    return Response.json(
      { error: "Zoho credentials not configured", code: "ZOHO_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  const dealsModule = ZohoEnv.dealsModule();
  const usersModule = ZohoEnv.usersModule();

  // ── 3. Obtain Zoho access token ─────────────────────────────────────────────
  const accessToken = await getZohoAccessToken();
  if (!accessToken) {
    return Response.json(
      { error: "Failed to obtain Zoho access token", code: "ZOHO_AUTH_FAILED" },
      { status: 502 }
    );
  }

  const supabase = getServiceClient();

  // ── 4. Sync users first (deals reference users via FK) ──────────────────────
  let userCounts: SyncCounts = { synced: 0, errors: 0 };
  try {
    const rawUsers = await fetchAllFromZoho(usersModule, accessToken);
    userCounts = await syncUsers(rawUsers, supabase);
    console.info(
      `[sync/full] Users — synced: ${userCounts.synced}, errors: ${userCounts.errors}`
    );
  } catch (err) {
    // Fetching users failed wholesale — log but continue to deals sync
    console.error("[sync/full] Users fetch failed:", err);
    userCounts = { synced: 0, errors: 1 };
  }

  // ── 5. Sync deals ───────────────────────────────────────────────────────────
  let dealCounts: SyncCounts = { synced: 0, errors: 0 };
  try {
    const rawDeals = await fetchAllFromZoho(dealsModule, accessToken, DEAL_FIELDS);
    dealCounts = await syncDeals(rawDeals, supabase);
    console.info(
      `[sync/full] Deals — synced: ${dealCounts.synced}, errors: ${dealCounts.errors}`
    );
  } catch (err) {
    // Fetching deals failed wholesale — log and continue to leaderboard refresh
    console.error("[sync/full] Deals fetch failed:", err);
    dealCounts = { synced: 0, errors: 1 };
  }

  // ── 6. Refresh leaderboard materialized view ────────────────────────────────
  const { error: rpcError } = await supabase.rpc("refresh_leaderboard");
  if (rpcError) {
    // Non-fatal — log but don't fail the whole sync
    console.error("[sync/full] Leaderboard refresh failed:", rpcError.message);
  }

  const durationMs = Date.now() - startMs;

  // ── 7. Log the full sync run ────────────────────────────────────────────────
  await logSync({
    source: "zoho",
    entityType: "full_sync",
    action: "update",
    status:
      dealCounts.errors === 0 && userCounts.errors === 0 ? "success" : "error",
    payload: {
      deals: dealCounts,
      users: userCounts,
      duration_ms: durationMs,
    },
  });

  return Response.json({
    ok: true,
    deals: dealCounts,
    users: userCounts,
    duration_ms: durationMs,
  });
}
