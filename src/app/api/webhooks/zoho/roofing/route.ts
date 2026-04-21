/**
 * Zoho → Supabase webhook receiver for the Roofing module (Phase 2 placeholder).
 *
 * Architecture:
 *   1. Validate HMAC-SHA256 signature  (security — must be first)
 *   2. Parse + validate JSON with Zod
 *   3. Respond HTTP 200 immediately    (Zoho requires < 3 s)
 *   4. Log receipt — NO processing until Phase 2
 *
 * This stub ensures Zoho never receives a 404 if a roofing webhook is
 * configured before Phase 2 processing is implemented.
 */

import { validateWebhookSignature } from "@/lib/zoho/validate-webhook";
import { ZohoWebhookEnvelopeSchema, normalizePayload } from "@/lib/zoho/schemas";
import { logSync } from "@/lib/zoho/sync-log";

// ─── POST handler ─────────────────────────────────────────────────────────────

export async function POST(request: Request): Promise<Response> {
  const rawBody = await request.text();

  // 1. Validate signature — reject immediately if invalid
  const signature = request.headers.get("X-Zoho-Webhook-Secret");
  const secret = process.env.ZOHO_WEBHOOK_SECRET;

  if (!secret) {
    console.error("[webhook/roofing] ZOHO_WEBHOOK_SECRET env var is not set");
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
      entityType: "roofing",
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
      entityType: "roofing",
      action: "update",
      payload: { raw: JSON.stringify(parsed).slice(0, 500) },
      status: "error",
      errorMessage: `Envelope validation failed: ${envelopeResult.error.message}`,
    });
    return Response.json({ ok: true });
  }

  // 4. Respond 200 immediately — Phase 2 will add async processing here
  const records = normalizePayload(envelopeResult.data);

  await logSync({
    source: "zoho",
    entityType: "roofing",
    action: "update",
    status: "success",
    errorMessage: `Roofing webhook received but not yet processed (Phase 2) — ${records.length} record(s)`,
  });

  return Response.json({ ok: true });
}
