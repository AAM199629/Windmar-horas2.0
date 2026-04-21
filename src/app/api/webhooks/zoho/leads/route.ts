/**
 * Zoho → Supabase webhook receiver for the Leads module.
 *
 * Architecture:
 *   1. Validate HMAC-SHA256 signature  (security — must be first)
 *   2. Parse + validate JSON with Zod
 *   3. Respond HTTP 200 immediately    (Zoho requires < 3 s)
 *   4. Process asynchronously          (upsert + deal-link + log)
 *
 * Errors in async processing are caught and logged — they never crash the
 * request or prevent Zoho from getting a 200 response.
 */

import { createClient } from "@supabase/supabase-js";
import { validateWebhookSignature } from "@/lib/zoho/validate-webhook";
import {
  ZohoWebhookEnvelopeSchema,
  ZohoLeadPayloadSchema,
  normalizePayload,
  type ZohoLeadPayload,
} from "@/lib/zoho/schemas";
import { mapZohoLeadToSupabase, mapLeadStatus } from "@/lib/zoho/mappers/leads";
import { lookupUserByZohoId } from "@/lib/zoho/user-lookup";
import { logSync } from "@/lib/zoho/sync-log";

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
  // 1. Read raw body text (required for signature validation — must happen first)
  const rawBody = await request.text();

  // 2. Validate signature — reject immediately if invalid
  const signature = request.headers.get("X-Zoho-Webhook-Secret");
  const secret = process.env.ZOHO_WEBHOOK_SECRET;

  if (!secret) {
    console.error("[webhook/leads] ZOHO_WEBHOOK_SECRET env var is not set");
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

  // 3. Parse JSON — return 200 even on bad JSON to prevent Zoho retry flood
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    await logSync({
      source: "zoho",
      entityType: "lead",
      action: "update",
      payload: { raw: rawBody.slice(0, 500) },
      status: "error",
      errorMessage: "Invalid JSON in webhook body",
    });
    return Response.json({ ok: true });
  }

  // 4. Validate envelope shape
  const envelopeResult = ZohoWebhookEnvelopeSchema.safeParse(parsed);
  if (!envelopeResult.success) {
    await logSync({
      source: "zoho",
      entityType: "lead",
      action: "update",
      payload: { raw: JSON.stringify(parsed).slice(0, 500) },
      status: "error",
      errorMessage: `Envelope validation failed: ${envelopeResult.error.message}`,
    });
    // Return 200 — bad shape shouldn't trigger infinite retries
    return Response.json({ ok: true });
  }

  // 5. Respond IMMEDIATELY — Zoho requires < 3 s
  //    All processing (upsert, deal-link, logging) runs asynchronously below
  const records = normalizePayload(envelopeResult.data);
  processLeadsAsync(records).catch((err) =>
    console.error("[webhook/leads] Unhandled async error:", err)
  );

  return Response.json({ ok: true });
}

// ─── Async processing (runs after 200 response is sent) ──────────────────────

async function processLeadsAsync(
  records: Array<Record<string, unknown>>
): Promise<void> {
  const supabase = getServiceClient();

  for (const raw of records) {
    // Narrow to typed payload
    const parsedResult = ZohoLeadPayloadSchema.safeParse(raw);
    if (!parsedResult.success) {
      await logSync({
        source: "zoho",
        entityType: "lead",
        action: "update",
        payload: raw,
        status: "error",
        errorMessage: `Lead payload validation failed: ${parsedResult.error.message}`,
      });
      continue;
    }

    const zohoLead: ZohoLeadPayload = parsedResult.data;

    try {
      // Resolve consultant (Owner lookup)
      const consultantId = zohoLead.Owner?.id
        ? await lookupUserByZohoId(zohoLead.Owner.id, supabase)
        : null;

      // Check if this is a new record (for correct create vs. update log action)
      const { data: existing } = await supabase
        .from("leads")
        .select("id")
        .eq("zoho_id", zohoLead.id)
        .maybeSingle();

      // Build upsert payload
      const leadRow = mapZohoLeadToSupabase(zohoLead, consultantId);

      // Upsert — Zoho is always source of truth
      const { error: upsertError } = await supabase
        .from("leads")
        .upsert(leadRow, { onConflict: "zoho_id" });

      if (upsertError) {
        throw new Error(`Supabase upsert failed: ${upsertError.message}`);
      }

      await logSync({
        source: "zoho",
        entityType: "lead",
        zohoId: zohoLead.id,
        action: existing === null ? "create" : "update",
        status: "success",
      });

      // Side effect: if the lead is sold, attempt to link it to a matching deal.
      // This runs after logging so a link failure never obscures the upsert result.
      const mappedStatus = mapLeadStatus(zohoLead.Lead_Status);
      if (mappedStatus === "sold") {
        await linkLeadToDeal(zohoLead.id, supabase).catch((err: unknown) =>
          console.error(
            `[webhook/leads] Deal-link side effect failed for lead ${zohoLead.id}:`,
            err
          )
        );
      }
    } catch (err) {
      await logSync({
        source: "zoho",
        entityType: "lead",
        zohoId: zohoLead.id,
        action: "update",
        payload: zohoLead,
        status: "error",
        errorMessage: String(err),
      });
    }
  }
}

// ─── Sold-lead → deal linking ─────────────────────────────────────────────────

/**
 * When a lead transitions to "sold", check whether a deal already exists
 * that shares the same Zoho lead ID (stored as `lead_zoho_id` on the deal)
 * and update its `lead_id` foreign key to point at the local lead row.
 *
 * This keeps the leads ↔ deals relationship consistent without requiring
 * both records to arrive in a specific order.
 *
 * NOTE: The `deals` table is expected to have a nullable `lead_id` (UUID FK)
 * and an optional `lead_zoho_id` (TEXT) column populated by the deals webhook.
 * If neither column exists yet, this function is a no-op (errors are swallowed).
 */
async function linkLeadToDeal(
  leadZohoId: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: ReturnType<typeof createClient<any>>
): Promise<void> {
  // Fetch the internal lead UUID we just upserted
  const { data: leadRow, error: leadError } = await supabase
    .from("leads")
    .select("id")
    .eq("zoho_id", leadZohoId)
    .maybeSingle();

  if (leadError || !leadRow) {
    console.warn(
      `[webhook/leads] linkLeadToDeal: could not find lead row for zoho_id=${leadZohoId}`
    );
    return;
  }

  // Find a deal that references this Zoho lead ID but has no local lead_id yet
  const { data: dealRow, error: dealError } = await supabase
    .from("deals")
    .select("id, lead_id")
    .eq("lead_zoho_id", leadZohoId)
    .maybeSingle();

  if (dealError) {
    // Column may not exist yet — log at warn level, not error
    console.warn(
      `[webhook/leads] linkLeadToDeal: deal lookup failed (column may not exist):`,
      dealError.message
    );
    return;
  }

  if (!dealRow) {
    // No matching deal yet — the deals webhook will do the reverse link when it arrives
    return;
  }

  if (dealRow.lead_id === leadRow.id) {
    // Already linked — nothing to do
    return;
  }

  const { error: updateError } = await supabase
    .from("deals")
    .update({ lead_id: leadRow.id })
    .eq("id", dealRow.id);

  if (updateError) {
    console.error(
      `[webhook/leads] linkLeadToDeal: failed to update deal ${dealRow.id}:`,
      updateError.message
    );
  } else {
    console.info(
      `[webhook/leads] Linked lead ${leadRow.id} → deal ${dealRow.id}`
    );
  }
}
