/**
 * Zoho → Supabase webhook receiver for the Users module.
 *
 * Architecture:
 *   1. Validate HMAC-SHA256 signature  (security — must be first)
 *   2. Parse + validate JSON with Zod
 *   3. Respond HTTP 200 immediately    (Zoho requires < 3 s)
 *   4. Process asynchronously:
 *        a. Upsert users table
 *        b. Cascade name/avatar changes to denormalised fields (if any)
 *        c. Log to sync_log
 *
 * Note: The `users` table is the source for all consultant_id / sales_assist_id
 * foreign key lookups. Keeping it up to date is critical for deal/lead accuracy.
 */

import { createClient } from "@supabase/supabase-js";
import { validateWebhookSignature } from "@/lib/zoho/validate-webhook";
import {
  ZohoWebhookEnvelopeSchema,
  ZohoUserPayloadSchema,
  normalizePayload,
  type ZohoUserPayload,
} from "@/lib/zoho/schemas";
import { mapZohoUserToSupabase } from "@/lib/zoho/mappers/users";
import { logSync } from "@/lib/zoho/sync-log";

// ─── Service client ───────────────────────────────────────────────────────────

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

// ─── POST handler ─────────────────────────────────────────────────────────────

export async function POST(request: Request): Promise<Response> {
  const rawBody = await request.text();

  // 1. Validate signature
  const signature = request.headers.get("X-Zoho-Webhook-Secret");
  const secret = process.env.ZOHO_WEBHOOK_SECRET;

  if (!secret) {
    console.error("[webhook/users] ZOHO_WEBHOOK_SECRET env var is not set");
    return Response.json(
      { error: "Server misconfiguration", code: "MISSING_SECRET" },
      { status: 500 }
    );
  }

  if (!validateWebhookSignature(rawBody, signature, secret)) {
    return Response.json(
      { error: "Invalid signature", code: "INVALID_SIGNATURE" },
      { status: 401 }
    );
  }

  // 2. Parse JSON
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    await logSync({
      source: "zoho",
      entityType: "user",
      action: "update",
      payload: { raw: rawBody.slice(0, 500) },
      status: "error",
      errorMessage: "Invalid JSON in webhook body",
    });
    return Response.json({ ok: true });
  }

  // 3. Validate envelope shape
  const envelopeResult = ZohoWebhookEnvelopeSchema.safeParse(parsed);
  if (!envelopeResult.success) {
    await logSync({
      source: "zoho",
      entityType: "user",
      action: "update",
      payload: { raw: JSON.stringify(parsed).slice(0, 500) },
      status: "error",
      errorMessage: `Envelope validation failed: ${envelopeResult.error.message}`,
    });
    return Response.json({ ok: true });
  }

  // 4. Respond IMMEDIATELY — fire-and-forget async processing
  const records = normalizePayload(envelopeResult.data);
  processUsersAsync(records).catch((err) =>
    console.error("[webhook/users] Unhandled async error:", err)
  );

  return Response.json({ ok: true });
}

// ─── Async processing ─────────────────────────────────────────────────────────

async function processUsersAsync(
  records: Array<Record<string, unknown>>
): Promise<void> {
  const supabase = getServiceClient();

  for (const raw of records) {
    const parsedResult = ZohoUserPayloadSchema.safeParse(raw);
    if (!parsedResult.success) {
      await logSync({
        source: "zoho",
        entityType: "user",
        action: "update",
        payload: raw,
        status: "error",
        errorMessage: `User payload validation failed: ${parsedResult.error.message}`,
      });
      continue;
    }

    const zohoUser: ZohoUserPayload = parsedResult.data;

    try {
      // Check if this is a new user
      const { data: existing } = await supabase
        .from("users")
        .select("id, name, avatar_url")
        .eq("zoho_id", zohoUser.id)
        .maybeSingle();

      const userRow = mapZohoUserToSupabase(zohoUser);

      // Upsert — Zoho is source of truth
      const { error: upsertError } = await supabase
        .from("users")
        .upsert(userRow, { onConflict: "zoho_id" });

      if (upsertError) {
        throw new Error(`Supabase upsert failed: ${upsertError.message}`);
      }

      // If name changed, existing deals/leads referencing this user already
      // join through the users table — no denormalised update needed unless
      // the schema stores a cached name. Currently the schema uses foreign keys
      // so no cascade update required here.
      //
      // If you add a denormalised `consultant_name` column to deals/leads in the
      // future, update those tables here using:
      //   await cascadeUserNameUpdate(supabase, existing.id, userRow.name);

      await logSync({
        source: "zoho",
        entityType: "user",
        zohoId: zohoUser.id,
        action: existing === null ? "create" : "update",
        status: "success",
      });
    } catch (err) {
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
}
