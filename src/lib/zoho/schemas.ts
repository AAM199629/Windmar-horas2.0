/**
 * Zod schemas for incoming Zoho CRM webhook payloads.
 *
 * Zoho sends payloads in two formats depending on the webhook version:
 *   Format 1 (classic): { data: [{ ...fields }], module: "Deals" }
 *   Format 2 (newer):   { Data: { ...fields }, module: "Deals", operation: "create" }
 *
 * NOTE: All custom field names are marked @verify — confirm against the client's
 * Zoho CRM before go-live.
 */

import { z } from "zod";

// ─── Shared primitives ────────────────────────────────────────────────────────

/** Zoho lookup field shape: { id: "...", name: "..." } */
const ZohoLookupFieldSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
});

// ─── Deal payload ─────────────────────────────────────────────────────────────

export const ZohoDealPayloadSchema = z.object({
  id: z.string(), // Zoho record ID — always present
  Deal_Name: z.string().optional(), // @verify
  Contact_Name: z.union([z.string(), ZohoLookupFieldSchema]).optional(), // @verify
  Street: z.string().optional(), // @verify
  City: z.string().optional(), // @verify
  Stage: z.string().optional(), // standard Zoho field
  Amount: z.union([z.number(), z.string()]).optional(), // standard Zoho field
  Closing_Date: z.string().optional(), // standard Zoho field (ISO date string)
  Lead_Source: z.string().optional(), // standard Zoho field
  Owner: ZohoLookupFieldSchema.optional(), // standard Zoho user lookup
  // Custom fields — @verify all API names below
  System_Size_kW: z.union([z.number(), z.string()]).optional(), // @verify
  Battery_Count: z.union([z.number(), z.string()]).optional(), // @verify
  Install_Date: z.string().optional(), // @verify
  Permit_Number: z.string().optional(), // @verify
  Permit_Status: z.string().optional(), // @verify
  Financing_Type: z.string().optional(), // @verify
  Sales_Assist: ZohoLookupFieldSchema.optional(), // @verify
  // Lead linkage — set on deals that originated from a Zoho Lead
  Lead_Id: z.string().optional(), // @verify — plain string Zoho Lead ID
  Lead: z.object({ id: z.string() }).optional(), // @verify — lookup object form
});

export type ZohoDealPayload = z.infer<typeof ZohoDealPayloadSchema>;

// ─── Lead payload ─────────────────────────────────────────────────────────────

export const ZohoLeadPayloadSchema = z.object({
  id: z.string(), // Zoho record ID — always present
  First_Name: z.string().optional(), // @verify
  Last_Name: z.string().optional(), // @verify
  Lead_Name: z.string().optional(), // @verify — may be combined full name
  Street: z.string().optional(), // @verify
  City: z.string().optional(), // @verify
  Zip_Code: z.string().optional(), // @verify
  Phone: z.string().optional(), // standard
  Email: z.string().optional(), // standard
  Lead_Status: z.string().optional(), // standard
  Lead_Source: z.string().optional(), // standard
  Owner: ZohoLookupFieldSchema.optional(), // standard
  Description: z.string().optional(), // @verify
  Lead_Number: z.string().optional(), // @verify — may not exist in PR org
});

export type ZohoLeadPayload = z.infer<typeof ZohoLeadPayloadSchema>;

// ─── User payload ─────────────────────────────────────────────────────────────
//
// Zoho sends user records in two naming conventions depending on whether the
// webhook originates from the CRM Users API (PascalCase) or a custom notification
// (lowercase). Both conventions are accepted here.
//
// PascalCase keys:  Full_Name, Email, Phone, Role, Profile, status
// lowercase keys:   full_name, email, phone, role/profile object, status

export const ZohoUserPayloadSchema = z.object({
  id: z.string(), // Zoho user ID — always present

  // ── Email (both conventions) ──────────────────────────────────────────────
  Email: z.string().optional(), // PascalCase — Zoho CRM Users API
  email: z.string().optional(), // lowercase — alternate format

  // ── Name (multiple aliases) ───────────────────────────────────────────────
  Full_Name: z.string().optional(), // PascalCase — primary Zoho CRM Users API field
  full_name: z.string().optional(), // @verify — lowercase alias
  name: z.string().optional(), // @verify — alternate name field
  display_name: z.string().optional(), // @verify — another alternate

  // ── Phone ─────────────────────────────────────────────────────────────────
  Phone: z.string().optional(), // PascalCase
  phone: z.string().optional(), // @verify — lowercase alias

  // ── Role / Profile ────────────────────────────────────────────────────────
  // Zoho may send the role as a plain string ("Admin", "Branch Manager", …)
  // or as a lookup object { id, name }. The Profile field is the primary source
  // for our UserRole mapping; Role is a secondary fallback.
  Role: z.string().optional(), // PascalCase plain string — spec payload
  Profile: z.string().optional(), // PascalCase plain string — spec payload
  profile: z
    .union([
      z.object({ id: z.string(), name: z.string().optional() }),
      z.string(),
    ])
    .optional(), // lowercase — object or string
  role: z
    .union([
      z.object({ id: z.string(), name: z.string().optional() }),
      z.string(),
    ])
    .optional(), // @verify — some orgs use role object

  // ── Status ────────────────────────────────────────────────────────────────
  status: z.string().optional(), // "active" | "inactive" | "Active" | "Inactive" @verify
});

export type ZohoUserPayload = z.infer<typeof ZohoUserPayloadSchema>;

// ─── Webhook envelope ─────────────────────────────────────────────────────────
// Handles both Zoho webhook formats.

/**
 * Format 1 (classic Zoho webhook body):
 *   { data: [{ ...fields }], module: "Deals" }
 */
const ZohoEnvelopeArraySchema = z.object({
  data: z.array(z.record(z.string(), z.unknown())),
  module: z.string().optional(),
  operation: z.string().optional(),
});

/**
 * Format 2 (newer Zoho webhook body):
 *   { Data: { ...fields }, module: "Deals", operation: "create" }
 */
const ZohoEnvelopeSingleSchema = z.object({
  Data: z.record(z.string(), z.unknown()),
  module: z.string().optional(),
  operation: z.string().optional(),
});

export const ZohoWebhookEnvelopeSchema = z.union([
  ZohoEnvelopeArraySchema,
  ZohoEnvelopeSingleSchema,
  // Format 3: bare array (some older Zoho versions send the array directly)
  z.array(z.record(z.string(), z.unknown())),
]);

export type ZohoWebhookEnvelope = z.infer<typeof ZohoWebhookEnvelopeSchema>;

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Normalises any of the three envelope formats into a flat array of raw records.
 * Each record is then narrowed by the module-specific schema in the route handler.
 */
export function normalizePayload(
  envelope: ZohoWebhookEnvelope
): Array<Record<string, unknown>> {
  if (Array.isArray(envelope)) {
    return envelope;
  }
  if ("data" in envelope) {
    return envelope.data;
  }
  if ("Data" in envelope) {
    return [envelope.Data];
  }
  return [];
}
