/**
 * Maps a validated Zoho Lead payload to a Supabase `leads` upsert object.
 *
 * IMPORTANT: All field names marked @verify MUST be confirmed against the
 * client's actual Zoho CRM API names before go-live.
 */

import { ZOHO_LEAD_STATUS_MAP } from "@/lib/zoho/field-map";
import type { ZohoLeadPayload } from "@/lib/zoho/schemas";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LeadInsert {
  zoho_id: string;
  deal_code: string;
  customer_name: string;
  address: string;
  city: string | null;
  municipio: string | null;
  zip_code: string | null;
  phone: string | null;
  email: string | null;
  status: string;
  source: string | null;
  consultant_id: string | null;
  notes: string | null;
  updated_at: string;
}

// ─── Status helper ────────────────────────────────────────────────────────────

/**
 * Maps a raw Zoho Lead_Status string to the Supabase LeadStatus enum value.
 * Falls back to "new" if unrecognised.
 */
export function mapLeadStatus(zohoStatus: string | undefined): string {
  if (!zohoStatus) return "new";
  return ZOHO_LEAD_STATUS_MAP[zohoStatus] ?? "new";
}

// ─── Main mapper ──────────────────────────────────────────────────────────────

/**
 * Converts a parsed Zoho Lead payload to a Supabase leads insert object.
 *
 * @param zoho          Validated Zoho payload
 * @param consultantId  Internal Supabase `users.id` for the Owner, or null
 * @returns             Object ready for `supabase.from('leads').upsert(...)`
 */
export function mapZohoLeadToSupabase(
  zoho: ZohoLeadPayload,
  consultantId: string | null
): LeadInsert {
  return {
    zoho_id: zoho.id,
    deal_code: zoho.Lead_Number ?? zoho.id, // @verify — Lead_Number may not exist in PR org
    customer_name: resolveCustomerName(zoho),
    address: zoho.Street ?? "", // @verify field name
    city: zoho.City ?? null, // @verify
    municipio: zoho.City ?? null, // @verify — same field as city, or a separate custom field
    zip_code: zoho.Zip_Code ?? null, // @verify
    phone: zoho.Phone ?? null,
    email: zoho.Email ?? null,
    status: mapLeadStatus(zoho.Lead_Status),
    source: zoho.Lead_Source ?? null,
    consultant_id: consultantId,
    notes: zoho.Description ?? null, // @verify
    updated_at: new Date().toISOString(),
  };
}

// ─── Private utilities ────────────────────────────────────────────────────────

/**
 * Resolves the customer name from whichever name fields are present.
 * Priority: First+Last → Lead_Name → empty string.
 */
function resolveCustomerName(zoho: ZohoLeadPayload): string {
  // Prefer concatenating First + Last if both are present
  if (zoho.First_Name || zoho.Last_Name) {
    return [zoho.First_Name, zoho.Last_Name]
      .filter(Boolean)
      .join(" ")
      .trim();
  }
  // Fallback to Lead_Name (Zoho may send a combined name field)
  if (zoho.Lead_Name) return zoho.Lead_Name;
  return "";
}
