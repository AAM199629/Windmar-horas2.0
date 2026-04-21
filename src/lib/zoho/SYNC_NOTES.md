# Zoho Sync Notes — Lead → Deal Linking

## How the lead→deal link works

Trigger: The leads webhook fires whenever a Zoho Lead record is created or updated.
After upserting the lead row, the handler checks `mapLeadStatus(zohoLead.Lead_Status)`.
If the result is `"sold"`, `linkLeadToDeal` is called as a side effect.

Fields relied on:
- `leads.zoho_id` — the Zoho record ID stored on the lead row.
- `deals.lead_zoho_id` — a TEXT column the deals webhook populates when it upserts a deal
  that originated from a lead (Zoho stores the originating lead ID on the deal).
- `deals.lead_id` — the nullable UUID FK that `linkLeadToDeal` sets to `leads.id`.

Link logic:
1. Look up the local `leads.id` by `zoho_id`.
2. Find a `deals` row where `lead_zoho_id = leads.zoho_id` and `lead_id` is unset (or different).
3. If found, `UPDATE deals SET lead_id = <leads.id>`.

## Race condition: lead webhook fires before the deal exists

If the lead transitions to "sold" before the corresponding deal webhook arrives,
`linkLeadToDeal` will find no `deals` row with a matching `lead_zoho_id` and silently
returns without writing anything. The link is then never retried by the lead webhook.

The deals webhook is expected to perform the reverse lookup (find the lead by `lead_zoho_id`
and set `lead_id`) when it upserts the new deal, but this reverse path is **not yet
implemented** in `src/app/api/webhooks/zoho/deals/route.ts`.

## Recommendation

Add a mirror of `linkLeadToDeal` inside the deals webhook's async processing loop:
after upserting a deal, if `deal.lead_zoho_id` is set, query `leads` for a matching
`zoho_id` and update `deal.lead_id`. This closes the race in both orderings:

- Deals-first: deal arrives → sets `lead_id` immediately once lead upserts.
- Leads-first (current): lead arrives → no deal yet → link skipped; deal arrives later
  → reverse link fills in `lead_id`.

Until then, use `POST /api/leads/[id]/convert` with a `dealId` to repair any missed links manually.
