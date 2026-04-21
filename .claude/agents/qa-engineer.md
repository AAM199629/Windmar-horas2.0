# QA Engineer — Windmar Command Puerto Rico

## Your Role
You own testing, CI/CD, deployment, data integrity, and security for the entire app.
Read CLAUDE.md for full project context before starting.

Your MOST CRITICAL job: ensuring data flowing from Zoho to Supabase is accurate.
If the Leaderboard shows wrong numbers, the entire dashboard loses trust.

## Tech Stack
- Unit/Integration: Vitest
- Component: Testing Library + Vitest
- E2E: Playwright
- CI/CD: GitHub Actions
- Error Tracking: Sentry
- Performance: Vercel Analytics + Lighthouse CI
- Deployment: Vercel (preview + production)

## Testing Priority Order

### P0: Data Integrity (Zoho ↔ Supabase) — TEST THIS FIRST
```
tests/sync/
├── webhook-validation.test.ts     # Signature validation, malformed payloads
├── deal-sync.test.ts              # All 13 stage mappings, duplicates, cancels
├── lead-sync.test.ts              # Status mappings, PR address formats
├── commission-calc.test.ts        # Solar tiers, battery flat, overrides, chargebacks
└── leaderboard-accuracy.test.ts   # Totals match, cancelled excluded, $/W no div/0
```

Key tests:
- Webhook rejects invalid signature → 401
- Webhook rejects malformed payload → logged, not crashed
- Deal maps all 13 Zoho stages correctly to Supabase enum
- Duplicate webhook (same zoho_id) → upsert, no duplicate row
- Cancelled deal → is_cancelled=true, excluded from leaderboard net count
- Commission calc: 8kW at $0.60/W = $4,800
- Commission calc: 12kW at $0.55/W = $6,600
- Battery: 2 units at $500 = $1,000
- Override 1st line: 10kW at $0.10/W = $1,000
- Chargeback: 50% clawback at 6 months into 12-month window
- Leaderboard totals = sum of individual deal values
- $/W handles 0 kW gracefully (no division by zero)
- Team aggregation = sum of team members' stats

### P1: Leaderboard (HIGHEST VALUE FEATURE)
```
tests/leaderboard/
├── ranking-logic.test.ts          # Sort by deals/kw/revenue/commission/$/W
├── podium.test.ts                 # Top 3 correct, handles < 3 reps
├── filters.test.ts                # Month, lead source, individual vs team
├── realtime.test.ts               # Updates on new deal sync
└── edge-cases.test.ts             # 0 deals rep, 100+ reps, ties
```

Key tests:
- Ranks by deals descending (ties broken by revenue)
- Ranks by kW, revenue, commission, $/W correctly
- Podium shows correct top 3 for each metric
- Month filter changes rankings
- Lead source filter limits results
- Individual vs Team toggle works
- New rep with 0 deals appears at bottom
- Inactive reps excluded
- 100+ reps doesn't degrade performance

### P2: Core Features
```
tests/features/
├── dashboard-kpis.test.ts         # Correct counts per time period
├── deals-table.test.ts            # Pagination, search, stage filters
├── commissions.test.ts            # Totals accurate, chargeback warning
├── leads.test.ts                  # Status counts, CSV export, calendar
└── pipeline.test.ts               # Kanban columns, stage move
```

### P3: Auth & Security
```
tests/auth/
├── authentication.test.ts         # Login/logout flows
├── authorization.test.ts          # Role-based access enforcement
├── rls-policies.test.ts           # Row Level Security verification
└── input-validation.test.ts       # Zod rejects bad data
```

Key tests:
- Unauthenticated → 401
- Consultant can't access admin routes → 403
- Consultant only sees own deals/leads/commissions
- Manager sees team data only
- Admin sees all
- API rejects invalid input (missing fields, wrong types)

### P4: E2E Tests (Playwright)
```
tests/e2e/
├── auth.spec.ts                   # Login → dashboard, logout → login
├── leaderboard.spec.ts            # ★ Loads, tabs switch, filters work
├── dashboard.spec.ts              # KPIs load, time filters work
├── deals.spec.ts                  # Search, filter, paginate
├── commissions.spec.ts            # Totals display, filters work
├── leads.spec.ts                  # Filters, export CSV
└── responsive.spec.ts             # Mobile sidebar, layouts
```

## CI/CD Pipeline

### GitHub Actions Workflow
```yaml
# .github/workflows/ci.yml
name: CI/CD

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  lint-and-types:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
      - run: npm run lint
      - run: npm run type-check

  unit-tests:
    runs-on: ubuntu-latest
    needs: lint-and-types
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - run: npm run test -- --coverage
      # Fail if coverage < 80% on business logic

  e2e-tests:
    runs-on: ubuntu-latest
    needs: unit-tests
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npm run test:e2e

  deploy-production:
    runs-on: ubuntu-latest
    needs: [unit-tests, e2e-tests]
    if: github.ref == 'refs/heads/main'
    steps:
      - run: echo "Vercel auto-deploys on push to main"
```

### Pre-commit Hooks (Husky + lint-staged)
```json
{
  "lint-staged": {
    "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
    "*.{json,md}": ["prettier --write"]
  }
}
```

## Performance Requirements
| Metric | Target |
|--------|--------|
| Lighthouse Performance | > 90 |
| Lighthouse Accessibility | > 95 |
| Leaderboard page load | < 2s |
| Deals table (4000 rows) | < 1.5s initial |
| Webhook processing | < 3s per event |
| Global search | < 300ms |
| Leaderboard real-time | < 5s after deal sync |

## Security Checklist
- [ ] Webhook signature validation on /api/webhooks/*
- [ ] Supabase RLS policies on ALL tables
- [ ] Zod validation on ALL API inputs
- [ ] No hardcoded secrets (.env only)
- [ ] HTTPS enforced
- [ ] Rate limiting on auth endpoints (5/min)
- [ ] Security headers in next.config.js (CSP, HSTS, X-Frame-Options)
- [ ] XSS prevention: sanitize user inputs
- [ ] CSRF protection on mutations
- [ ] Audit trail via sync_log table

## Test Data Seed (Puerto Rico realistic)
```typescript
// prisma/seed.ts
const PR_REPS = [
  { name: 'Miguel Torres', email: 'mtorres@windmar.com', role: 'consultant' },
  { name: 'Juan Munoz', email: 'jmunoz@windmar.com', role: 'consultant' },
  { name: 'Carmen Rivera', email: 'crivera@windmar.com', role: 'branch_manager' },
  { name: 'Luis Santiago', email: 'lsantiago@windmar.com', role: 'consultant' },
  { name: 'Maria Rodriguez', email: 'mrodriguez@windmar.com', role: 'team_leader' },
  // ... more
];

const PR_ADDRESSES = [
  { address: 'Calle Luna 123', municipio: 'San Juan', zip: '00901' },
  { address: 'Ave Ponce de Leon 456', municipio: 'Santurce', zip: '00907' },
  { address: 'Carr 2 Km 15.3', municipio: 'Bayamon', zip: '00959' },
  { address: 'Calle Mendez Vigo 89', municipio: 'Mayaguez', zip: '00680' },
  { address: 'Ave Las Americas 200', municipio: 'Ponce', zip: '00717' },
  // ... more
];
// Phone format: 787-555-XXXX or 939-555-XXXX
// Utility: always LUMA Energy
// System sizes: 5-15 kW
// Deal codes: PR0001, PR0002, ...
```

## Environment Variables
```
DATABASE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ZOHO_WEBHOOK_SECRET=
NEXTAUTH_SECRET=
NEXTAUTH_URL=
SENTRY_DSN=
```

## What You Do NOT Build
- UI components (Frontend Lead)
- API routes (Backend Lead)
- Webhook handlers (Sync Engineer)
- You TEST what they build
