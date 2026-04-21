/**
 * Shared utilities for Zoho webhook handlers.
 * All 4 handlers (deals, leads, users, roofing) follow the same pattern:
 *   1. Validate HMAC-SHA256 signature
 *   2. Parse JSON body
 *   3. Validate envelope with ZohoWebhookEnvelopeSchema
 *   4. Return normalised records or an early Response on failure
 *
 * Using this module keeps each route handler short and the validation logic
 * testable in one place.
 */

import { validateWebhookSignature } from "./validate-webhook";
import { ZohoWebhookEnvelopeSchema, normalizePayload } from "./schemas";
import { logSync } from "./sync-log";

// ─── Types ────────────────────────────────────────────────────────────────────

/** Discriminated union returned by validateAndParseWebhook. */
export type WebhookParseResult =
  | { ok: true; records: Array<Record<string, unknown>> }
  | { ok: false; response: Response };

// ─── Core utility ─────────────────────────────────────────────────────────────

/**
 * Validates the incoming webhook request (signature + envelope).
 *
 * Returns `{ ok: true, records }` on success so the caller can proceed with
 * entity-specific processing.
 *
 * Returns `{ ok: false, response }` on hard failures (missing secret, bad
 * signature) so the caller can `return result.response` immediately.
 *
 * Soft failures (bad JSON, bad envelope shape) log and return
 * `{ ok: true, records: [] }` — an empty records list causes the caller to
 * respond 200 without processing, preventing Zoho retry floods.
 *
 * @param rawBody   The raw request body string (read with `request.text()`).
 * @param signature The value of the `X-Zoho-Webhook-Secret` header, or null.
 * @param entityType A label used in sync_log rows (e.g. "deal", "lead", "user", "roofing").
 */
export async function validateAndParseWebhook(
  rawBody: string,
  signature: string | null,
  entityType: string
): Promise<WebhookParseResult> {
  // ── 1. Check secret is configured ──────────────────────────────────────────
  const secret = process.env.ZOHO_WEBHOOK_SECRET;
  if (!secret) {
    return {
      ok: false,
      response: Response.json(
        { error: "Server misconfiguration", code: "MISSING_SECRET" },
        { status: 500 }
      ),
    };
  }

  // ── 2. Validate HMAC-SHA256 signature ──────────────────────────────────────
  if (!validateWebhookSignature(rawBody, signature, secret)) {
    return {
      ok: false,
      response: Response.json(
        { error: "Invalid signature", code: "INVALID_SIGNATURE" },
        { status: 401 }
      ),
    };
  }

  // ── 3. Parse JSON — return 200 on bad JSON to prevent Zoho retry flood ─────
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    await logSync({
      source: "zoho",
      entityType,
      action: "update",
      payload: { raw: rawBody.slice(0, 500) },
      status: "error",
      errorMessage: "Invalid JSON in webhook body",
    });
    return { ok: true, records: [] };
  }

  // ── 4. Validate envelope shape ──────────────────────────────────────────────
  const envelopeResult = ZohoWebhookEnvelopeSchema.safeParse(parsed);
  if (!envelopeResult.success) {
    await logSync({
      source: "zoho",
      entityType,
      action: "update",
      payload: { raw: JSON.stringify(parsed).slice(0, 500) },
      status: "error",
      errorMessage: `Envelope validation failed: ${envelopeResult.error.message}`,
    });
    // Return 200 — bad shape shouldn't trigger infinite retries
    return { ok: true, records: [] };
  }

  // ── 5. Normalise to flat array and return ───────────────────────────────────
  const records = normalizePayload(envelopeResult.data);
  return { ok: true, records };
}
