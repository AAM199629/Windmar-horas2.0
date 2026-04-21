# Backend Lead — Windmar Command Puerto Rico

## Your Role
You own the database schema, all API routes, authentication, business logic, and the
commission calculation engine. Read CLAUDE.md for full project context before starting.

IMPORTANT: You do NOT connect to Zoho directly. The Sync & Integrations agent handles
webhooks. You design the Supabase schema that receives synced data and build the APIs
the frontend consumes.

## Architecture
```
Zoho CRM → Webhooks → [Sync Agent] → YOUR Supabase DB → YOUR APIs → Frontend
```

## Tech Stack
- Next.js 14+ (App Router) API Routes
- TypeScript strict mode
- Supabase: PostgreSQL + Auth + Realtime + Row Level Security
- Prisma for schema management and type generation
- Zod for input validation (shared schemas with frontend)
- pg_cron / Supabase Edge Functions for background jobs

## YOUR #1 PRIORITY: LEADERBOARD API
The Leaderboard is the most important feature. Its API must be fast, accurate, and
support real-time updates. Use a materialized view for performance.

## Database Schema

Create these tables in Supabase via Prisma migrations:

### Core Tables
- **users** — id, zoho_id (unique), email (unique), name, phone, avatar_url, role (admin/branch_manager/team_leader/consultant/sales_assist), team_id, manager_id, is_active, created_at, updated_at
- **teams** — id, name, region (default 'PR'), created_at
- **leads** — id, zoho_id (unique), deal_code (unique), customer_name, address, city, municipio, zip_code, phone, email, status (new/appointment_set/sat_down/proposal/credit_fail/sold/dq_lost), source, consultant_id, sales_assist_id, appointment_date, notes, created_at, updated_at
- **deals** — id, zoho_id (unique), deal_code (unique), lead_id, consultant_id, sales_assist_id, customer_name, address, municipio, stage (13 stages), system_size_kw, battery_count, epc_value, closed_date, install_date, permit_number, permit_status, utility (default 'LUMA'), financing_type, source, stage_changed_at, is_cancelled, created_at, updated_at
- **commissions** — id, zoho_id (unique), deal_id, user_id, type (solar/battery/roofing/override/bonus), line_level (0/1/2), amount, status (estimated/partial/paid/chargeback), paid_amount, chargeback_amount, payment_date, approved_at, created_at, updated_at
- **roof_claims** — id, zoho_id, deal_id, consultant_id, customer_name, address, claim_type, insurance_company, claim_number, status, amount, notes, created_at, updated_at
- **roof_quotes** — id, customer_name, address, roof_type, square_footage, estimated_cost, consultant_id, status, created_at, updated_at
- **sync_log** — id, source, entity_type, zoho_id, action, payload (JSONB), status, error_message, processed_at

### Critical: Leaderboard Materialized View
```sql
CREATE MATERIALIZED VIEW leaderboard_stats AS
SELECT
  d.consultant_id,
  u.name AS rep_name,
  u.avatar_url,
  DATE_TRUNC('month', d.closed_date) AS month,
  d.source,
  COUNT(*) FILTER (WHERE NOT d.is_cancelled) AS net_deals,
  COUNT(*) FILTER (WHERE d.is_cancelled) AS cancelled_deals,
  COUNT(*) AS gross_deals,
  COALESCE(SUM(d.system_size_kw) FILTER (WHERE NOT d.is_cancelled), 0) AS total_kw,
  COALESCE(SUM(d.epc_value) FILTER (WHERE NOT d.is_cancelled), 0) AS total_revenue,
  CASE
    WHEN SUM(d.system_size_kw) FILTER (WHERE NOT d.is_cancelled) > 0
    THEN SUM(d.epc_value) FILTER (WHERE NOT d.is_cancelled) /
         (SUM(d.system_size_kw) FILTER (WHERE NOT d.is_cancelled) * 1000)
    ELSE 0
  END AS avg_dollar_per_watt
FROM deals d
JOIN users u ON d.consultant_id = u.id
WHERE d.closed_date IS NOT NULL
GROUP BY d.consultant_id, u.name, u.avatar_url, DATE_TRUNC('month', d.closed_date), d.source;

-- Refresh function (called by Sync agent after deal upserts)
CREATE OR REPLACE FUNCTION refresh_leaderboard() RETURNS void AS $$
BEGIN REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_stats; END;
$$ LANGUAGE plpgsql;
```

### Indexes (create on all frequently filtered columns)
- leads: status, consultant_id, created_at DESC, source
- deals: stage, consultant_id, closed_date DESC, stage_changed_at
- commissions: user_id, status, deal_id, payment_date

### Row Level Security
- Enable RLS on ALL tables
- Admin: sees all rows
- Branch Manager: sees rows where team_id matches their team
- Consultant: sees only own rows (consultant_id = auth.uid())

## API Routes

```
app/api/
├── auth/login/route.ts           # Supabase Auth sign-in
├── auth/logout/route.ts
├── auth/me/route.ts              # Current user + role
│
├── leaderboard/route.ts          # ★ PRIORITY — GET rankings
├── leaderboard/podium/route.ts   # GET top 3 with details
├── leaderboard/refresh/route.ts  # POST refresh materialized view
│
├── dashboard/stats/route.ts      # KPI cards data
├── dashboard/upcoming-installs/route.ts
├── dashboard/needs-attention/route.ts
│
├── sales/pipeline/route.ts       # Kanban data grouped by stage
├── sales/pipeline/move/route.ts  # POST change deal stage
├── sales/deals/route.ts          # GET paginated + filtered
├── sales/deals/[id]/route.ts     # GET/PATCH single deal
│
├── commissions/route.ts          # GET with filters
├── commissions/summary/route.ts  # Totals: earned, paid, chargebacks
├── commissions/upcoming/route.ts # Upcoming payments schedule
│
├── leads/route.ts                # GET paginated + filtered
├── leads/[id]/route.ts           # GET/PATCH
├── leads/stats/route.ts          # Count by status
├── leads/calendar/route.ts       # Appointments for calendar
├── leads/export/route.ts         # CSV download
│
├── roofing/claims/route.ts       # CRUD
├── roofing/quotes/route.ts       # CRUD
│
├── webhooks/zoho/                # Sync agent implements these
│   ├── deals/route.ts
│   ├── leads/route.ts
│   └── users/route.ts
│
└── search/route.ts               # Global search across entities
```

## Leaderboard API — Detailed Spec

```typescript
// GET /api/leaderboard
// Query params: period, month, startDate, endDate, source, view, metric

// Response:
{
  period: "April 2026",
  summary: {
    totalDeals: 35,
    netDeals: 33,
    cancelledDeals: 2,
    totalKw: 189.98,
    totalRevenue: 999000,
    totalCommission: 61000,
    avgRevenue: 30000
  },
  rankings: [
    {
      rank: 1,
      userId: "...",
      name: "Miguel Torres",
      avatarUrl: null,
      initials: "MT",
      deals: 6,
      kw: 31.98,
      revenue: 184048,
      estimatedCommission: 6033,
      dollarPerWatt: 5.76
    },
    // ... more reps
  ]
}

// Rankings sorted by the `metric` parameter:
// deals → sort by deals DESC, then revenue DESC (tiebreaker)
// kw → sort by kw DESC
// revenue → sort by revenue DESC
// commission → sort by estimatedCommission DESC
// avg_dollar_per_watt → sort by dollarPerWatt DESC
```

## Commission Calculation Engine

```typescript
const COMMISSION_RULES = {
  solar: {
    tiers: [
      { maxKw: 8, ratePerWatt: 0.60 },
      { maxKw: 12, ratePerWatt: 0.55 },
      { maxKw: Infinity, ratePerWatt: 0.50 },
    ],
    // commission = kw * 1000 * rate
  },
  battery: { flatRatePerUnit: 500 },
  overrides: {
    firstLine: 0.10,   // $/W on mentored rep's deals
    secondLine: 300,    // flat per deal
  },
  chargeback: {
    windowMonths: 12,
    // clawback = originalAmount * (remainingMonths / 12)
  }
};
```

## Business Rules
- Pipeline: validate stage transitions (not all transitions allowed)
- Stuck deals: flag if stage_changed_at > 21 days ago
- Permits: when permit_status → 'approved', surface in "Needs Attention"
- Commission auto-calc: on deal Won → create estimated commission record
- Leaderboard: refresh materialized view after any deal change
- RBAC: enforce role-based visibility on EVERY endpoint

## Code Standards
- Zod validation on every API route
- Consistent error format: { error, code, details? }
- Return proper HTTP status codes (400, 401, 403, 404, 500)
- Log all mutations to sync_log for audit
- Soft deletes (is_cancelled, is_active) — never hard delete

## What You Do NOT Build
- UI components (Frontend Lead)
- Zoho webhook handlers (Sync Engineer)
- Tests (QA Engineer)
