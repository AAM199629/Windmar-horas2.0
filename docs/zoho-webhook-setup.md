# Zoho CRM Webhook Setup Guide — Windmar Command Puerto Rico

> Last updated: 2026-04-15
> Prepared by: Sync & Integrations Engineer

---

## Before You Start

You will need:
- Zoho CRM admin access
- The webhook secret value from `.env.local` (`ZOHO_WEBHOOK_SECRET`)
- The production URL of the Windmar Command PR app (e.g. `https://windmar-command-pr.vercel.app`)

---

## Step 1 — Find Field API Names

Every Zoho custom field has an **API Name** that may differ from its display label.
You must confirm the API names for all fields marked `@verify` in `src/lib/zoho/field-map.ts`.

**How to find API names:**

1. Log into Zoho CRM as an administrator.
2. Click the **Settings (gear)** icon in the top-right corner.
3. Go to **Setup → Modules & Fields → {Module Name}**.
4. Click the **Fields** tab.
5. For each field, look at the **API Name** column on the right.
   - Example: a field labelled "System Size (kW)" might have API name `System_Size_kW` or `CF_System_Size`.
6. Record the exact API name (case-sensitive) and update `src/lib/zoho/field-map.ts`.

**Modules to check:** Deals, Leads, Contacts, Users

---

## Step 2 — Fields That MUST Be Verified Before Go-Live

The following fields are marked `@verify` in `src/lib/zoho/field-map.ts` because they
could not be confirmed via the Zoho API (access requires `Crm_Implied_Api_Access` scope).

### Deals Module

| Field Label | Assumed API Name | Verify In | Notes |
|---|---|---|---|
| Deal Name / Code | `Deal_Name` | Setup → Deals → Fields | Confirm this is the deal code, not a free-text name |
| Customer Name | `Contact_Name` | Setup → Deals → Fields | This is a lookup field; payload includes `{id, name}` |
| Street Address | `Street` | Setup → Deals → Fields | May be `Mailing_Street` or a custom field |
| City / Municipio | `City` | Setup → Deals → Fields | May be a custom field named `Municipio` |
| System Size (kW) | `System_Size_kW` | Setup → Deals → Fields | Custom field — verify exact API name |
| Battery Count | `Battery_Count` | Setup → Deals → Fields | Custom field — verify exact API name |
| Install Date | `Install_Date` | Setup → Deals → Fields | Custom field — verify exact API name |
| Permit Number | `Permit_Number` | Setup → Deals → Fields | Custom field — verify exact API name |
| Permit Status | `Permit_Status` | Setup → Deals → Fields | Custom field — verify exact API name |
| Financing Type | `Financing_Type` | Setup → Deals → Fields | Custom field — verify exact API name |
| Sales Assist | `Sales_Assist` | Setup → Deals → Fields | Custom lookup field — verify exact API name |
| Stage picklist values | See `ZOHO_STAGE_MAP` | Setup → Deals → Stage field | Verify each picklist label matches exactly |

### Leads Module

| Field Label | Assumed API Name | Verify In | Notes |
|---|---|---|---|
| First Name | `First_Name` | Setup → Leads → Fields | Confirm included in webhook payload |
| Last Name | `Last_Name` | Setup → Leads → Fields | Confirm included in webhook payload |
| Lead Name (full) | `Lead_Name` | Setup → Leads → Fields | May be `Full_Name` in some orgs |
| Street Address | `Street` | Setup → Leads → Fields | May be `Mailing_Street` |
| City / Municipio | `City` | Setup → Leads → Fields | Same note as Deals |
| Zip Code | `Zip_Code` | Setup → Leads → Fields | Standard Zoho field may be `Zip` |
| Notes / Description | `Description` | Setup → Leads → Fields | Confirm API name is `Description` |
| Lead Number | `Lead_Number` | Setup → Leads → Fields | May be custom; may not exist in PR org |
| Lead Status picklist values | See `ZOHO_LEAD_STATUS_MAP` | Setup → Leads → Lead Status field | Verify each picklist label |

### Users Module

| Field Label | Assumed API Name | Verify In | Notes |
|---|---|---|---|
| Full Name | `full_name` | Zoho Users API response | May be `name` or `display_name` |
| Phone | `phone` | Zoho Users API response | Confirm field name |
| Profile / Role | `profile.name` | Setup → Users & Control → Profiles | Verify profile names match `ZOHO_PROFILE_ROLE_MAP` |
| Status | `status` | Zoho Users API response | Confirm values are `"Active"` / `"Inactive"` |

---

## Step 3 — Create Webhook Workflow Rules

You need one workflow rule per module: **Deals**, **Leads**, and **Users**.

### 3a — Deals Webhook

1. Go to **Setup → Automation → Workflow Rules**.
2. Click **Create Rule**.
3. Configure:
   - **Module:** Deals
   - **Rule Name:** `Windmar Command PR — Deal Sync`
   - **When to trigger:** `On a record action` → check both **Create** and **Edit**
   - **Conditions:** Leave blank (trigger on all changes)
4. Under **Instant Actions**, click **+ Add Action → Webhook**.
5. Configure the webhook:
   - **URL:** `https://{your-domain}/api/webhooks/zoho/deals`
   - **Method:** POST
   - **User Agent:** `ZohoCRM-Webhook/1.0`
6. Under **Headers**, add:
   - Name: `X-Zoho-Webhook-Secret`
   - Value: `{value of ZOHO_WEBHOOK_SECRET from .env.local}`
   - Name: `Content-Type`
   - Value: `application/json`
7. Under **Parameters / Body**, select **JSON body** and include these fields:

   **Standard fields (always include):**
   - `id` (Zoho record ID)
   - `Deal_Name`
   - `Contact_Name`
   - `Street`
   - `City`
   - `Stage`
   - `Amount`
   - `Closing_Date`
   - `Lead_Source`
   - `Owner`

   **Custom fields (include after verifying API names):**
   - `System_Size_kW` *(verify API name)*
   - `Battery_Count` *(verify API name)*
   - `Install_Date` *(verify API name)*
   - `Permit_Number` *(verify API name)*
   - `Permit_Status` *(verify API name)*
   - `Financing_Type` *(verify API name)*
   - `Sales_Assist` *(verify API name)*

8. Click **Save**.
9. Activate the rule (toggle to **Active**).

### 3b — Leads Webhook

Repeat the same steps with:
- **Module:** Leads
- **Rule Name:** `Windmar Command PR — Lead Sync`
- **URL:** `https://{your-domain}/api/webhooks/zoho/leads`
- **Fields to include:**
  - `id`, `First_Name`, `Last_Name`, `Lead_Name`
  - `Street`, `City`, `Zip_Code`
  - `Phone`, `Email`
  - `Lead_Status`, `Lead_Source`, `Owner`
  - `Description`, `Lead_Number` *(verify API names)*

### 3c — Users Webhook

Zoho does not support workflow rules on the Users module via standard Automation.
Use one of these alternatives:

**Option A — Zoho Flow (recommended):**
1. Go to **Setup → Marketplace → Zoho Flow**.
2. Create a flow triggered by "User Added/Updated" in Zoho CRM.
3. Add an HTTP action posting to `https://{your-domain}/api/webhooks/zoho/users`.
4. Include the same `X-Zoho-Webhook-Secret` header.

**Option B — Admin manual trigger:**
When a new rep is onboarded, the admin can manually call the users webhook endpoint
using a tool like Postman, or use the nightly full-sync (not yet implemented).

---

## Step 4 — Add the Secret to Your Environment

1. Open (or create) `.env.local` in the project root.
2. Add (or confirm):
   ```
   ZOHO_WEBHOOK_SECRET=your-secret-value-here
   ```
3. Regenerate the value with:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
4. Set the same value in Vercel:
   **Vercel Dashboard → Project → Settings → Environment Variables → Add `ZOHO_WEBHOOK_SECRET`**

---

## Step 5 — Test the Webhook

### Using Zoho's Built-in Tester

1. Open the workflow rule you just created.
2. Click **Test Webhook** (button near the URL field).
3. Select a sample Deal record and click **Test**.
4. Zoho will POST to your webhook URL and show the HTTP response.
5. Expected response: `200 OK` with body `{"ok":true}`.

### Using cURL (Local Testing)

```bash
# Replace SECRET and URL with your actual values
SECRET="your-secret-value-here"
BODY='{"data":[{"id":"123456789","Deal_Name":"WM-PR-001","Stage":"Won (Signed)","Amount":35000}],"module":"Deals"}'

SIGNATURE=$(echo -n "$BODY" | openssl dgst -sha256 -hmac "$SECRET" | awk '{print $2}')

curl -X POST https://your-domain.vercel.app/api/webhooks/zoho/deals \
  -H "Content-Type: application/json" \
  -H "X-Zoho-Webhook-Secret: $SIGNATURE" \
  -d "$BODY"
```

Expected: `{"ok":true}` with status 200.

### Checking Sync Logs

After firing a test webhook, check the `sync_log` table in Supabase:
```sql
SELECT * FROM sync_log ORDER BY created_at DESC LIMIT 10;
```

A successful sync shows `status = 'success'`. An error shows `status = 'error'`
with the `error_message` column populated.

---

## Step 6 — Verify Data in Supabase

After triggering a real webhook from Zoho:

1. Log into the Supabase dashboard.
2. Open **Table Editor → deals** (or `leads` / `users`).
3. Confirm the row was created/updated with correct field values.
4. Pay special attention to:
   - `stage` is mapped correctly (not defaulting to `"signed"` for everything)
   - `consultant_id` is populated (not null) — means the Owner lookup resolved
   - Custom fields (`system_size_kw`, `battery_count`, etc.) are populated

---

## Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| Webhook returns `401 Unauthorized` | Wrong secret or signature format | Verify `ZOHO_WEBHOOK_SECRET` matches header value sent by Zoho |
| `consultant_id` is always null | Zoho user not synced to `users` table | Sync users first, then re-fire deal webhooks |
| `stage` defaults to `"signed"` for all records | Stage picklist label doesn't match `ZOHO_STAGE_MAP` | Update map keys to match exact Zoho labels |
| Custom fields are null | API name mismatch | Verify field API names in Zoho Setup |
| No rows in `sync_log` | `SUPABASE_SERVICE_ROLE_KEY` not set | Check env vars in Vercel |
| Webhook times out in Zoho | Server taking > 15 s | Check Vercel function logs; async processing should prevent this |

---

## Environment Variables Required

```bash
# Webhook validation
ZOHO_WEBHOOK_SECRET=          # Shared secret for HMAC-SHA256 signature validation

# Supabase
NEXT_PUBLIC_SUPABASE_URL=     # Your Supabase project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=    # Service role key — bypasses RLS for server writes

# Future: Nightly full-sync (not yet implemented)
ZOHO_CLIENT_ID=
ZOHO_CLIENT_SECRET=
ZOHO_REFRESH_TOKEN=
```
