/**
 * Maps a validated Zoho Deal payload to a Supabase `deals` upsert object.
 *
 * IMPORTANT: All field names on the left-hand side of mappings are marked @verify
 * in field-map.ts — they MUST be confirmed against the client's Zoho CRM before go-live.
 */

import { ZOHO_STAGE_MAP } from "@/lib/zoho/field-map";
import type { ZohoDealPayload } from "@/lib/zoho/schemas";

// ─── Types ────────────────────────────────────────────────────────────────────

/**
 * Represents the columns we write to the `deals` table via upsert.
 * Subset of the full Deal row — only fields we control from Zoho sync.
 */
export interface DealInsert {
  zoho_id: string;
  deal_code: string;
  customer_name: string;
  address: string;
  municipio: string | null;
  stage: string;
  system_size_kw: number | null;
  battery_count: number | null;
  epc_value: number | null;
  closed_date: string | null;
  install_date: string | null;
  permit_number: string | null;
  permit_status: string | null;
  utility: "LUMA"; // hardcoded for Puerto Rico
  financing_type: string | null;
  source: string | null;
  consultant_id: string | null;
  sales_assist_id: string | null;
  is_cancelled: boolean;
  stage_changed_at: string | null;
  updated_at: string;
}

// ─── Stage helper ─────────────────────────────────────────────────────────────

/**
 * Maps a raw Zoho stage string to the Supabase DealStage enum value.
 * Falls back to "signed" if the stage is unrecognised (safe default — flags for review).
 */
export function mapStage(zohoStage: string | undefined): string {
  if (!zohoStage) return "signed";
  return ZOHO_STAGE_MAP[zohoStage] ?? "signed";
}

// ─── Main mapper ──────────────────────────────────────────────────────────────

/**
 * Converts a parsed Zoho Deal payload to a Supabase deals insert object.
 *
 * @param zoho            Validated Zoho payload
 * @param consultantId    Internal Supabase `users.id` for the Owner, or null
 * @param salesAssistId   Internal Supabase `users.id` for the Sales_Assist, or null
 * @param stageChanged    Whether the stage differs from the currently stored value
 * @returns               Object ready for `supabase.from('deals').upsert(...)`
 */
export function mapZohoDealToSupabase(
  zoho: ZohoDealPayload,
  consultantId: string | null,
  salesAssistId: string | null,
  stageChanged: boolean
): DealInsert {
  const mappedStage = mapStage(zoho.Stage);
  const isCancelled = mappedStage === "cancelled";

  // Resolve customer name from the Contact_Name lookup (can be object or string)
  const customerName = resolveContactName(zoho.Contact_Name);

  return {
    zoho_id: zoho.id,
    deal_code: zoho.Deal_Name ?? zoho.id, // @verify — fallback to zoho_id if no deal name
    customer_name: customerName,
    address: zoho.Street ?? "", // @verify field name
    municipio: zoho.City ?? null, // @verify — may be a custom "Municipio" field
    stage: mappedStage,
    system_size_kw: toNumberOrNull(zoho.System_Size_kW), // @verify custom field
    battery_count: toIntOrNull(zoho.Battery_Count) ?? 0, // @verify custom field
    epc_value: toNumberOrNull(zoho.Amount),
    closed_date: zoho.Closing_Date ?? null,
    install_date: zoho.Install_Date ?? null, // @verify custom field
    permit_number: zoho.Permit_Number ?? null, // @verify custom field
    permit_status: zoho.Permit_Status ?? null, // @verify custom field
    utility: "LUMA" as const, // hardcoded — Windmar PR uses LUMA Energy
    financing_type: zoho.Financing_Type ?? null, // @verify custom field
    source: zoho.Lead_Source ?? null,
    consultant_id: consultantId,
    sales_assist_id: salesAssistId,
    is_cancelled: isCancelled,
    stage_changed_at: stageChanged ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };
}

// ─── Private utilities ────────────────────────────────────────────────────────

function resolveContactName(
  field: ZohoDealPayload["Contact_Name"]
): string {
  if (!field) return "";
  if (typeof field === "string") return field;
  // Zoho lookup object: { id: "...", name: "..." }
  return field.name ?? "";
}

function toNumberOrNull(value: number | string | undefined): number | null {
  if (value === undefined || value === null) return null;
  const n = typeof value === "number" ? value : parseFloat(String(value));
  return isNaN(n) ? null : n;
}

function toIntOrNull(value: number | string | undefined): number | null {
  if (value === undefined || value === null) return null;
  const n = typeof value === "number" ? Math.round(value) : parseInt(String(value), 10);
  return isNaN(n) ? null : n;
}
