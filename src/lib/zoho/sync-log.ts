/**
 * Sync log helper — writes every sync event to the `sync_log` table.
 *
 * Uses the service-role client (bypasses RLS).
 * NEVER throws — all errors are caught internally so a logging failure
 * never affects the webhook response path.
 */

import { createClient } from "@supabase/supabase-js";

// Use a raw Supabase client here (not the cookie-based server client) because
// sync-log can be called from background async functions that run after the
// Next.js request/response cycle has ended — cookies are unavailable then.
function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
}

export interface SyncLogEntry {
  source?: string;
  entityType: string;
  zohoId?: string;
  action: "create" | "update" | "delete";
  payload?: unknown;
  status: "success" | "error" | "pending";
  errorMessage?: string;
}

/**
 * Inserts a row into `sync_log`.
 * Truncates payload/errorMessage to prevent large rows.
 * Safe to `await` — will not throw.
 */
export async function logSync(entry: SyncLogEntry): Promise<void> {
  try {
    const supabase = getServiceClient();

    // Truncate large payloads so we don't store MBs of Zoho JSON
    const safePayload =
      entry.payload !== undefined
        ? truncatePayload(entry.payload)
        : undefined;

    const safeError = entry.errorMessage
      ? entry.errorMessage.slice(0, 1000)
      : undefined;

    const { error } = await supabase.from("sync_log").insert({
      source: entry.source ?? "zoho",
      entity_type: entry.entityType,
      zoho_id: entry.zohoId ?? null,
      action: entry.action,
      payload: safePayload ?? null,
      status: entry.status,
      error_message: safeError ?? null,
      processed_at: new Date().toISOString(),
    });

    if (error) {
      // Log to console only — never throw
      console.error("[sync-log] Failed to write sync log:", error.message);
    }
  } catch (err) {
    console.error("[sync-log] Unexpected error writing sync log:", err);
  }
}

/**
 * Converts payload to a JSON-safe object, truncating string values that are
 * too long to avoid storing massive raw payloads in production.
 */
function truncatePayload(payload: unknown): unknown {
  try {
    const json = JSON.stringify(payload);
    if (json.length <= 4000) {
      return payload;
    }
    // Store a truncated raw string instead
    return { _truncated: true, raw: json.slice(0, 4000) };
  } catch {
    return { _error: "payload not serialisable" };
  }
}
