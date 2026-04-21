/**
 * Zoho CRM → Supabase field mapping for Windmar Command Puerto Rico
 *
 * IMPORTANT: Fields marked @verify MUST be confirmed against the client's
 * actual Zoho CRM field API names before go-live. Navigate to:
 *   Zoho CRM → Setup → Developer Space → APIs → API Name
 * or:
 *   Zoho CRM → Setup → Modules & Fields → {Module} → Fields → "API Name" column
 *
 * Last updated: 2026-04-15
 * Built from spec template — Zoho CRM API returned NO_PERMISSION (needs Crm_Implied_Api_Access)
 */

// ─── Deal Stage Mapping ───────────────────────────────────────────────────────
// Maps Zoho stage label (as it appears in the Deals Stage picklist)
// → Supabase DealStage enum value
//
// @verify ALL labels: go to Zoho → Deals module → Stage field → Picklist values

export const ZOHO_STAGE_MAP: Record<string, string> = {
  "Won (Signed)": "signed", // @verify exact picklist label
  "Pre-Engineering": "pre_engineering", // @verify
  "Engineering Complete": "engineering_complete", // @verify
  "NTP Submitted": "ntp_submitted", // @verify
  "NTP Approved": "ntp_approved", // @verify
  "Permit Submitted": "permit_submitted", // @verify
  "Permit Approved": "permit_approved", // @verify
  "Installation Scheduled": "installation_scheduled", // @verify
  Installed: "installed", // @verify
  "Inspection Passed": "inspection_passed", // @verify
  "PTO Submitted": "pto_submitted", // @verify
  "PTO Approved": "pto_approved", // @verify
  Cancelled: "cancelled", // @verify
} as const;

// ─── Lead Status Mapping ──────────────────────────────────────────────────────
// Maps Zoho Lead_Status picklist value → Supabase LeadStatus enum value
//
// @verify ALL labels: go to Zoho → Leads module → Lead Status field → Picklist values

export const ZOHO_LEAD_STATUS_MAP: Record<string, string> = {
  New: "new",
  "Appointment Set": "appointment_set",
  "Appointment Booked": "appointment_set", // @verify — may use this label instead
  "Sat Down": "sat_down",
  Proposal: "proposal",
  "M0 - Proposal": "proposal", // @verify — Florida-specific label; may not exist in PR org
  "Credit Fail": "credit_fail",
  Sold: "sold",
  DQ: "dq_lost",
  Lost: "dq_lost",
  "DQ/Lost": "dq_lost", // @verify — may use a combined label
} as const;

// ─── Zoho User Profile → UserRole Mapping ────────────────────────────────────
// Maps Zoho profile name → Supabase UserRole enum value
//
// @verify: go to Zoho → Setup → Users & Control → Profiles to see profile names

export const ZOHO_PROFILE_ROLE_MAP: Record<string, string> = {
  Administrator: "admin", // @verify
  Admin: "admin", // @verify — may use this label
  "Branch Manager": "branch_manager", // @verify
  "Team Leader": "team_leader", // @verify
  "Sales Consultant": "consultant", // @verify
  Consultant: "consultant", // @verify
  "Sales Rep": "consultant", // spec mapping
  "Sales Assist": "sales_assist", // @verify
  "Sales Assistant": "sales_assist", // spec mapping — alternate label
  Standard: "consultant", // @verify — fallback for standard Zoho profile
} as const;

// ─── Deal Field API Names (Zoho → Supabase column) ───────────────────────────
// Left side: Zoho field API name (must match exactly)
// Right side: Supabase column name
//
// Standard Zoho Deals fields do not need @verify.
// Custom fields (those added by Windmar's Zoho admin) MUST be verified.

export const DEAL_FIELD_MAP = {
  id: "zoho_id", // Zoho internal record ID — always present
  Deal_Name: "deal_code", // @verify — may differ from deal code; confirm mapping intent
  Contact_Name: "customer_name", // @verify — this is a lookup; payload may include {name, id}
  Street: "address", // @verify — may be Mailing_Street or a custom address field
  City: "municipio", // @verify — Zoho standard "City" vs. custom "Municipio" field
  Stage: "stage", // standard Zoho Deals field — confirmed
  Amount: "epc_value", // standard Zoho Deals field — confirmed
  Closing_Date: "closed_date", // standard Zoho Deals field — confirmed
  Lead_Source: "source", // standard Zoho Deals field — confirmed
  Owner: "consultant_id", // standard Zoho user lookup — confirmed (payload: {name, id})
  // --- Custom fields: API names MUST be verified in Zoho Setup → Modules → Deals → Fields ---
  System_Size_kW: "system_size_kw", // @verify custom field API name
  Battery_Count: "battery_count", // @verify custom field API name
  Install_Date: "install_date", // @verify custom field API name
  Permit_Number: "permit_number", // @verify custom field API name
  Permit_Status: "permit_status", // @verify custom field API name
  Financing_Type: "financing_type", // @verify custom field API name
  Sales_Assist: "sales_assist_id", // @verify custom lookup field API name
} as const;

// ─── Lead Field API Names (Zoho → Supabase column) ───────────────────────────

export const LEAD_FIELD_MAP = {
  id: "zoho_id", // Zoho internal record ID — always present
  First_Name: "first_name", // @verify — standard; confirm included in webhook payload
  Last_Name: "last_name", // @verify — standard; confirm included in webhook payload
  Lead_Name: "customer_name", // @verify — Zoho may combine First+Last as "Full_Name" or "Lead_Name"
  Street: "address", // @verify — may be Mailing_Street
  City: "municipio", // @verify — see Deal City note above
  Zip_Code: "zip_code", // @verify — standard Zoho field may be "Zip" not "Zip_Code"
  Phone: "phone", // standard — confirmed
  Email: "email", // standard — confirmed
  Lead_Status: "status", // standard — confirmed
  Lead_Source: "source", // standard — confirmed
  Owner: "consultant_id", // standard Zoho user lookup
  Description: "notes", // @verify — standard Zoho field; confirm API name is "Description"
  Lead_Number: "deal_code", // @verify — may be custom; may not exist in PR org
} as const;

// ─── User Field API Names (Zoho → Supabase column) ───────────────────────────
// Zoho Users API (not CRM module records) — fields confirmed from Zoho docs

export const USER_FIELD_MAP = {
  id: "zoho_id", // Zoho user ID
  email: "email", // confirmed
  full_name: "name", // @verify — may be "display_name" or "name"
  phone: "phone", // @verify
  profile: "role", // Zoho profile object: { id, name } → mapped via ZOHO_PROFILE_ROLE_MAP
  status: "is_active", // @verify — Zoho "Active"/"Inactive" → boolean
} as const;
