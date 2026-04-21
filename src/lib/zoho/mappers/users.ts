/**
 * Maps a validated Zoho User payload to a Supabase `users` upsert object.
 *
 * IMPORTANT: All field names marked @verify MUST be confirmed against the
 * client's actual Zoho CRM profile/user API response before go-live.
 */

import { ZOHO_PROFILE_ROLE_MAP } from "@/lib/zoho/field-map";
import type { ZohoUserPayload } from "@/lib/zoho/schemas";
import type { UserRole } from "@/types";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UserInsert {
  zoho_id: string;
  email: string;
  name: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  updated_at: string;
}

// ─── Role helper ──────────────────────────────────────────────────────────────

/**
 * Maps a Zoho profile/role value to the Supabase UserRole enum value.
 *
 * Accepts both PascalCase string fields (e.g. zoho.Profile = "Admin") and the
 * lowercase profile object variant ({ id, name }). The lookup order is:
 *   1. Profile (PascalCase string) — spec primary source
 *   2. Role   (PascalCase string) — spec secondary source
 *   3. profile (lowercase object or string) — legacy/alternate format
 *   4. role   (lowercase object or string) — legacy/alternate format
 *
 * Falls back to "consultant" if the value is unrecognised — safest default
 * (minimal permissions; admin can promote manually).
 */
export function mapUserRole(zoho: ZohoUserPayload): UserRole {
  // Build a list of candidate profile name strings to check, in priority order
  const candidates: Array<string | undefined> = [
    // PascalCase plain strings (spec payload)
    zoho.Profile,
    zoho.Role,
    // Lowercase variants — may be string or lookup object
    typeof zoho.profile === "string" ? zoho.profile : zoho.profile?.name,
    typeof zoho.role === "string" ? zoho.role : zoho.role?.name,
  ];

  for (const candidate of candidates) {
    if (candidate) {
      const mapped = ZOHO_PROFILE_ROLE_MAP[candidate] as UserRole | undefined;
      if (mapped) return mapped;
    }
  }

  return "consultant"; // safe default
}

// ─── Main mapper ──────────────────────────────────────────────────────────────

/**
 * Converts a parsed Zoho User payload to a Supabase users insert object.
 *
 * Handles both PascalCase (spec payload) and lowercase field naming conventions
 * from Zoho CRM webhooks.
 *
 * @param zoho  Validated Zoho user payload
 * @returns     Object ready for `supabase.from('users').upsert(...)`
 */
export function mapZohoUserToSupabase(zoho: ZohoUserPayload): UserInsert {
  return {
    zoho_id: zoho.id,
    // PascalCase Email takes priority, then lowercase email, then synthetic fallback
    email:
      zoho.Email ?? zoho.email ?? `unknown-${zoho.id}@windmarhome.com`, // @verify — email should always be present
    name: resolveUserName(zoho),
    // PascalCase Phone takes priority, then lowercase phone
    phone: zoho.Phone ?? zoho.phone ?? null, // @verify
    role: mapUserRole(zoho),
    is_active: resolveIsActive(zoho.status),
    updated_at: new Date().toISOString(),
  };
}

// ─── Private utilities ────────────────────────────────────────────────────────

/**
 * Resolves the display name from whichever name field is present.
 * Priority: Full_Name (PascalCase spec) → full_name → name → display_name
 *           → Email/email → zoho.id (last resort).
 */
function resolveUserName(zoho: ZohoUserPayload): string {
  return (
    zoho.Full_Name ?? // PascalCase — Zoho CRM Users API primary field
    zoho.full_name ?? // @verify — lowercase alias
    zoho.name ?? // @verify
    zoho.display_name ?? // @verify
    zoho.Email ?? // PascalCase email as last-resort name
    zoho.email ?? // lowercase email as last-resort name
    zoho.id
  );
}

/**
 * Converts Zoho's status string to a boolean `is_active`.
 * Case-insensitive: "active" / "Active" → true; anything else → false.
 * When the field is absent, defaults to true (assume active).
 * @verify the exact status values used in the client's Zoho org.
 */
function resolveIsActive(status: string | undefined): boolean {
  if (!status) return true; // assume active if field absent
  return status.toLowerCase() === "active";
}
