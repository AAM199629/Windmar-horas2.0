/**
 * Zoho → Supabase webhook receiver for the Deals module.
 *
 * Architecture:
 *   1. Validate HMAC-SHA256 signature  (security — must be first)
 *   2. Parse + validate JSON with Zod
 *   3. Respond HTTP 200 immediately    (Zoho requires < 3 s)
 *   4. Process asynchronously          (upsert + leaderboard refresh + log)
 *
 * Errors in async processing are caught and logged — they never crash the
 * request or prevent Zoho from getting a 200 response.
 */

import { createClient } from "@supabase/supabase-js";
import { validateWebhookSignature } from "@/lib/zoho/validate-webhook";
import {
  ZohoWebhookEnvelopeSchema,
  ZohoDealPayloadSchema,
  normalizePayload,
  type ZohoDealPayload,
} from "@/lib/zoho/schemas";
import { mapZohoDealToSupabase, mapStage } from "@/lib/zoho/mappers/deals";
import { lookupUserByZohoId } from "@/lib/zoho/user-lookup";
import { logSync } from "@/lib/zoho/sync-log";
import { recalcCommissions } from "@/lib/commissions/recalc";

// ─── Service client (for background processing — no cookie context needed) ───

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

  // 1. Validate signature — reject immediately if invalid
  const signature = request.headers.get("X-Zoho-Webhook-Secret");
  const secret = process.env.ZOHO_WEBHOOK_SECRET;

  if (!secret) {
    console.error("[webhook/deals] ZOHO_WEBHOOK_SECRET env var is not set");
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

  // 2. Parse JSON — return 200 even on bad JSON to prevent Zoho retry flood
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    await logSync({
      source: "zoho",
      entityType: "deal",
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
      entityType: "deal",
      action: "update",
      payload: { raw: JSON.stringify(parsed).slice(0, 500) },
      status: "error",
      errorMessage: `Envelope validation failed: ${envelopeResult.error.message}`,
    });
    // Return 200 — bad shape shouldn't trigger infinite retries
    return Response.json({ ok: true });
  }

  // 4. Respond IMMEDIATELY — Zoho requires < 3 s
  //    Processing happens asynchronously below
  const records = normalizePayload(envelopeResult.data);
  processDealsAsync(records).catch((err) =>
    console.error("[webhook/deals] Unhandled async error:", err)
  );

  return Response.json({ ok: true });
}

// ─── Async processing (runs after 200 response is sent) ──────────────────────

async function processDealsAsync(
  records: Array<Record<string, unknown>>
): Promise<void> {
  const supabase = getServiceClient();

  for (const raw of records) {
    // Narrow to typed payload
    const parsed = ZohoDealPayloadSchema.safeParse(raw);
    if (!parsed.success) {
      await logSync({
        source: "zoho",
        entityType: "deal",
        action: "update",
        payload: raw,
        status: "error",
        errorMessage: `Deal payload validation failed: ${parsed.error.message}`,
      });
      continue;
    }

    const zohoDeal: ZohoDealPayload = parsed.data;

    try {
      // Resolve consultant (Owner lookup)
      const consultantId = zohoDeal.Owner?.id
        ? await lookupUserByZohoId(zohoDeal.Owner.id, supabase)
        : null;

      // Resolve sales assist (@verify field name: Sales_Assist)
      const salesAssistId = zohoDeal.Sales_Assist?.id
        ? await lookupUserByZohoId(zohoDeal.Sales_Assist.id, supabase)
        : null;

      // Detect stage change (for stage_changed_at)
      const { data: existing } = await supabase
        .from("deals")
        .select("stage")
        .eq("zoho_id", zohoDeal.id)
        .maybeSingle();

      const incomingStage = mapStage(zohoDeal.Stage);
      const stageChanged =
        existing === null || existing?.stage !== incomingStage;

      // Build upsert payload
      const dealRow = mapZohoDealToSupabase(
        zohoDeal,
        consultantId,
        salesAssistId,
        stageChanged
      );

      // Upsert — Zoho is always source of truth
      const { error: upsertError } = await supabase
        .from("deals")
        .upsert(dealRow, { onConflict: "zoho_id" });

      if (upsertError) {
        throw new Error(`Supabase upsert failed: ${upsertError.message}`);
      }

      // Recalculate commissions after every successful deal upsert
      const { data: savedDeal } = await supabase
        .from("deals")
        .select(
          "id, system_size_kw, battery_count, consultant_id, sales_assist_id, is_cancelled, stage, epc_value"
        )
        .eq("zoho_id", zohoDeal.id)
        .single();

      if (savedDeal) {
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

        // Reverse-link: if the lead arrived first its webhook may have found no
        // matching deal (race condition). Close that gap here by looking up the
        // lead by zoho_id and writing deal.lead_id when it's unset.
        const leadZohoId = zohoDeal.Lead_Id ?? zohoDeal.Lead?.id;
        if (leadZohoId) {
          const { data: matchedLead } = await supabase
            .from("leads")
            .select("id")
            .eq("zoho_id", leadZohoId)
            .maybeSingle();

          if (matchedLead) {
            // Set deal → lead FK
            await supabase
              .from("deals")
              .update({ lead_id: matchedLead.id } as unknown as never)
              .eq("id", savedDeal.id as string);

            // Mark lead as sold if it hasn't been already
            await supabase
              .from("leads")
              .update({
                status: "sold",
                updated_at: new Date().toISOString(),
              } as unknown as never)
              .eq("id", matchedLead.id)
              .neq("status", "sold");
          }
        }
      }

      // Refresh leaderboard materialized view when deal data changes
      if (stageChanged || zohoDeal.Closing_Date) {
        try {
          await supabase.rpc("refresh_leaderboard");
        } catch (err) {
          console.error("[webhook/deals] Leaderboard refresh failed:", err);
        }
      }

      await logSync({
        source: "zoho",
        entityType: "deal",
        zohoId: zohoDeal.id,
        action: existing === null ? "create" : "update",
        status: "success",
      });
    } catch (err) {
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
}
