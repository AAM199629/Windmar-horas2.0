# Test Plan — windmar-horas

**Project:** Windmar Home Solutions Puerto Rico — Internal Hours & Sales Dashboard  
**Version:** 1.0  
**Date:** 2026-06-01  
**Author:** QA Engineer  
**Environment:** Node.js 20+, Next.js 16, Vitest 4, Playwright 1.60

---

## 1. Overview

### Project Summary
`windmar-horas` is a Next.js internal dashboard for Windmar Home Solutions Puerto Rico. It processes shift data from STIP (MySQL), sales data from Amazon Redshift (via Zoho CRM), and auxiliary data from Smartsheet. Data is cached in Upstash Redis. Authentication is handled by NextAuth v5.

### Test Scope
This plan covers:
- Unit tests: pure business logic in `src/lib/`
- API route integration tests: mocked external dependencies
- E2E browser tests: authentication flows, navigation, key page behaviors
- Performance targets per route
- Data integrity rules
- Edge cases
- Accessibility checklist

### Out of Scope
- Database schema migrations
- Zoho CRM webhook payload handling beyond basic validation
- Third-party service uptime (Redis, Redshift, STIP, Smartsheet)

### Test Environments
| Environment | URL | Purpose |
|---|---|---|
| Local | http://localhost:3000 | Development testing |
| Preview | Vercel preview URL | PR validation |
| Production | Internal Vercel URL | Smoke tests only |

---

## 2. Functional Test Cases

### 2.1 Horas (Hours Analysis) — `/horas`

| ID | Description | Preconditions | Steps | Expected Result | Status |
|---|---|---|---|---|---|
| H-01 | Page loads KPI cards | User logged in, data uploaded for current week | Navigate to /horas | Four KPI cards visible: total employees, horasSinACO avg, horasConACO avg, below-threshold count | PENDING |
| H-02 | CSV upload — valid file | Admin role, valid Shifter CSV | Click Upload, select valid CSV, submit | Success toast, employee list refreshes, employeeCount > 0 | PENDING |
| H-03 | CSV upload — missing weekKey | Admin role | POST to /api/upload without weekKey | 400 response with code MISSING_PARAMS | PENDING |
| H-04 | CSV upload — empty file | Admin role | Upload CSV with only header row | 200 response, employeeCount = 0 | PENDING |
| H-05 | Channel filter — Cambaceo tab | Data with multiple channel types | Click Cambaceo tab | Only cambaceo employees shown | PENDING |
| H-06 | Channel filter — Mall tab | Data with multiple channel types | Click Mall tab | Only mall employees shown | PENDING |
| H-07 | Employee card expands | At least one employee exists | Click employee card | Shift detail table visible with date, hours, canal, status columns | PENDING |
| H-08 | Hours threshold badge — below | Employee with < 24.5 horasSinACO | View employee card | Warning badge visible | PENDING |
| H-09 | Hours threshold badge — above | Employee with >= 24.5 horasSinACO | View employee card | Success/check badge visible | PENDING |
| H-10 | Nomina section — admin sees it | Admin role | Navigate to /horas | Nómina section visible | PENDING |
| H-11 | Nomina section — viewer hidden | Viewer role | Navigate to /horas | Nómina section NOT visible | PENDING |
| H-12 | Nomina save | Admin, data loaded | Fill sick/vacation hours, click Save | Success confirmation, data persisted in Redis | PENDING |
| H-13 | Nomina export | Admin, saved nomina data | Click Export Nómina | XLSX file downloaded | PENDING |
| H-14 | Week selector changes data | Multiple weeks uploaded | Select a previous week | Employee data refreshes for selected week | PENDING |
| H-15 | AutoClockedOut exclusion | Employee has ACO shifts | View employee horasSinACO | horasSinACO < horasConACO when ACO shifts exist | PENDING |
| H-16 | Excluded shifts (showroom) not displayed | CSV has showroom shifts | Upload CSV with showroom rows | Showroom employees NOT in employee list | PENDING |

### 2.2 Canal Cambaceo — `/canales/cambaceo`

| ID | Description | Preconditions | Steps | Expected Result | Status |
|---|---|---|---|---|---|
| CA-01 | Page loads with performance data | Redshift available, shift data exists | Navigate to /canales/cambaceo | Coordinador table, vendedor table, weekly breakdown visible | PENDING |
| CA-02 | Month selector updates data | Multiple months with data | Change month selector | Charts and tables refresh for selected month | PENDING |
| CA-03 | Coordinador row shows leads count | Leads data in Redshift | View coordinador table | Leads column populated per coordinador | PENDING |
| CA-04 | Vendedor row shows turnos/ventas | Shift + sales data exists | View vendedor table | turnosCompleted, turnosMissed, ventasCambaceo populated | PENDING |
| CA-05 | Completion rate calculated correctly | Known set of completed/missed | View totals row | completionRate = completed / (completed + missed) | PENDING |
| CA-06 | Weekly breakdown chart displays | Multiple weeks in month | View weekly chart | Bar chart shows turnosCompleted and turnosMissed per week | PENDING |
| CA-07 | No data state | No data for selected month | Select month with no data | Empty state message shown, no errors | PENDING |

### 2.3 Canal Mall — `/canales/mall`

| ID | Description | Preconditions | Steps | Expected Result | Status |
|---|---|---|---|---|---|
| M-01 | Ventas por ubicación chart loads | Redshift available | Navigate to /canales/mall | Bar chart with 10+ location bars | PENDING |
| M-02 | Click location bar opens deal modal | Deal data in Redshift | Click location bar in chart | Modal opens with deal list for that location | PENDING |
| M-03 | Deal modal closes | Modal is open | Click close/× button | Modal dismisses | PENDING |
| M-04 | Deal modal — shows pipeline breakdown | Deal data exists | Open modal for location | Deals grouped by pipeline visible | PENDING |
| M-05 | Detalle mensual table | Monthly data available | View detalle mensual section | Table with month, ventas, leads columns | PENDING |
| M-06 | Ventas por pipeline chart | Pipeline data in Redshift | View pipeline chart | Recharts bar chart with all 5 pipelines | PENDING |
| M-07 | Leads por ubicación chart | Lead data in Redshift | View leads chart | Chart showing lead counts per location | PENDING |
| M-08 | Year selector changes data | Data across multiple years | Change year | All charts refresh for selected year | PENDING |
| M-09 | Export to XLSX | Deal data visible | Click Export | XLSX file downloads with deal data | PENDING |
| M-10 | Cancelled deals excluded from counts | Mix of active/cancelled deals | View ventas count | Cancelled deals marked separately, not counted as wins | PENDING |

### 2.4 Canal Independiente — `/canales/independiente`

| ID | Description | Preconditions | Steps | Expected Result | Status |
|---|---|---|---|---|---|
| I-01 | Page loads sales by lead source | Redshift available | Navigate to /canales/independiente | Table/chart with lead source breakdown | PENDING |
| I-02 | Month filter works | Data in multiple months | Change month | Table updates | PENDING |
| I-03 | Does not show mall/HD locations | Mix of channel data | View data | No "mall" or "home depot" entries in table | PENDING |
| I-04 | No data state | No independiente data | Select empty period | Empty state message, no JS errors | PENDING |

### 2.5 Asalariados — `/asalariados`

| ID | Description | Preconditions | Steps | Expected Result | Status |
|---|---|---|---|---|---|
| AS-01 | Employee list loads | Active asalariados in Redshift | Navigate to /asalariados | List of Empleado - Consultor/Lider/Gerente employees | PENDING |
| AS-02 | Ventas by month visible | VentaRow data available | View asalariado card | Monthly solar, roofing, water, pps, cdbg counts | PENDING |
| AS-03 | Monthly target shown correctly | Known month | View target column | April-Sep shows 5, Oct-Mar shows 3 | PENDING |
| AS-04 | Grace period badge displayed | Employee hired in last 2 months | View new employee | Grace period badge visible, no comunicado warning | PENDING |
| AS-05 | Comunicado 1 shown after 1 miss | Employee missed 1 month target | View employee | "Comunicado 1" badge visible | PENDING |
| AS-06 | Comunicado 2 shown after 2 misses | Employee missed 2 consecutive months | View employee | "Comunicado 2" badge visible | PENDING |
| AS-07 | Terminación shown after 3+ misses | Employee missed 3 consecutive months | View employee | "Terminación" badge visible in red | PENDING |
| AS-08 | Weighted score calculated | Known sales mix | View employee score | score = solar×1 + roofing×1 + cdbg×1 + water×0.5 + pps×0.5 + asistidas×0.5 | PENDING |
| AS-09 | Comunicado records save | Admin role | Approve comunicado | Record saved with approvedBy, approvedAt | PENDING |
| AS-10 | Export asalariados | Data visible | Click Export | CSV/XLSX downloads | PENDING |
| AS-11 | Filter by sales role | Multiple roles in list | Select "Empleado - Gerente" filter | Only gerentes shown | PENDING |

### 2.6 Ventas — `/ventas`

| ID | Description | Preconditions | Steps | Expected Result | Status |
|---|---|---|---|---|---|
| V-01 | Trends chart loads | 6 months of Redshift data | Navigate to /ventas | Line/bar chart with monthly totals visible | PENDING |
| V-02 | byCanal breakdown correct | Known data | View chart | Cambaceo, mall, independiente series shown | PENDING |
| V-03 | byPipeline breakdown correct | Known data | View pipeline chart | Solar, roofing, water, pps series shown | PENDING |
| V-04 | Redis cache — first visit MISS | Cold cache | Load /ventas | X-Cache: MISS in API response headers | PENDING |
| V-05 | Redis cache — second visit HIT | Warm cache | Reload /ventas | X-Cache: HIT in API response headers | PENDING |
| V-06 | Months=12 shows 12 months | Switch to 12-month view | Change period selector | 12 monthly data points in chart | PENDING |
| V-07 | Home depot channel maps to mall | home depot data in Redshift | View byCanal.mall | Home depot ventas included in mall total | PENDING |

### 2.7 Promotores — `/promotores`

| ID | Description | Preconditions | Steps | Expected Result | Status |
|---|---|---|---|---|---|
| P-01 | Page loads promotor list | Smartsheet vendedores with Promotor role | Navigate to /promotores | List of promotores visible | PENDING |
| P-02 | Lead stats from Zoho | Zoho token valid, current month | View promotor card | Leads, citas, orientaciones counts visible | PENDING |
| P-03 | No data state | No promotores in Smartsheet | Load page | Empty state message | PENDING |
| P-04 | Month selector works | Multiple months | Change month | Lead stats refresh | PENDING |

### 2.8 Bingo — `/bingo`

| ID | Description | Preconditions | Steps | Expected Result | Status |
|---|---|---|---|---|---|
| B-01 | Bingo board renders for player | Player with challenges | Navigate to /bingo | 5×5 bingo board visible with 25 challenges | PENDING |
| B-02 | Completed challenge is highlighted | Some challenges completed | View board | Completed cells visually distinct (green/checked) | PENDING |
| B-03 | Lines completed count correct | Known set of completions | View player stats | linesCompleted matches actual completed rows/cols/diagonals | PENDING |
| B-04 | Board completed badge | All 25 challenges done | View board | Board completed banner visible | PENDING |
| B-05 | Prize amount displayed | Board/lines completed | View player stats | USD prize amount visible | PENDING |
| B-06 | Leaderboard sorted by lines | Multiple players | View leaderboard | Players sorted by linesCompleted desc | PENDING |

### 2.9 Accounts — `/accounts`

| ID | Description | Preconditions | Steps | Expected Result | Status |
|---|---|---|---|---|---|
| AC-01 | User list visible to admin | Admin role | Navigate to /accounts | List of users with email, name, role | PENDING |
| AC-02 | Create user form | Admin role | Click "New User", fill form, submit | User created, appears in list | PENDING |
| AC-03 | Delete user | Admin role, user exists | Click Delete on user | User removed from list | PENDING |
| AC-04 | Non-admin cannot access accounts | Viewer role | Navigate to /accounts | 403 or redirect | PENDING |
| AC-05 | Password is bcrypt hashed | Create user | Check DB after creation | Password stored as bcrypt hash, not plaintext | PENDING |

---

## 3. Auth & Authorization Tests

### 3.1 Login Flow

| ID | Description | Steps | Expected Result | Status |
|---|---|---|---|---|
| AUTH-01 | Valid credentials redirect to /horas | Enter valid email/password, submit | Redirect to /horas | PENDING |
| AUTH-02 | Invalid credentials show error | Enter wrong password | Alert/error message visible | PENDING |
| AUTH-03 | Empty form prevented | Submit empty form | Form validation prevents submit | PENDING |
| AUTH-04 | Unauthenticated → /login redirect | Access any protected route without session | Redirect to /login | PENDING |
| AUTH-05 | Session persists across page reload | Log in, reload page | Still authenticated | PENDING |
| AUTH-06 | Logout clears session | Click logout | Redirected to /login, session cleared | PENDING |

### 3.2 Role-Based Access

| Route | admin | supervisor | viewer |
|---|---|---|---|
| /horas (view) | ALLOW | ALLOW | ALLOW |
| /horas (nomina section) | ALLOW | DENY | DENY |
| /horas (upload CSV) | ALLOW | DENY | DENY |
| /asalariados (comunicados) | ALLOW | ALLOW | DENY |
| /accounts | ALLOW | DENY | DENY |
| /ventas | ALLOW | ALLOW | ALLOW |
| /canales/mall | ALLOW | ALLOW | ALLOW |
| /canales/cambaceo | ALLOW | ALLOW | ALLOW |
| /promotores | ALLOW | ALLOW | ALLOW |
| /bingo | ALLOW | ALLOW | ALLOW |

### 3.3 API Route Authorization

| ID | Description | Expected Result | Status |
|---|---|---|---|
| AUTH-API-01 | POST /api/upload without session | 401 Unauthorized | PENDING |
| AUTH-API-02 | POST /api/nomina/:week without admin | 403 Forbidden | PENDING |
| AUTH-API-03 | GET /api/health (no auth required) | 200 OK | PENDING |
| AUTH-API-04 | DELETE /api/accounts/users/:email without admin | 403 Forbidden | PENDING |

---

## 4. Performance Targets

All targets measured from first byte to interactive (TTI) in a production-like environment. Redis cache is Upstash (edge-optimized). Redshift queries use a persistent connection pool.

| Route | Cold (no cache) | Warm (Redis cache) | Notes |
|---|---|---|---|
| /login | < 1s | < 0.5s | No external data |
| /horas | < 3s | < 2s | STIP MySQL + Redis KV |
| /canales/cambaceo | < 4s | < 2s | Redshift + KV weekly reports |
| /canales/mall | < 5s | < 2.5s | Redshift deals + leads (large dataset) |
| /canales/independiente | < 4s | < 2s | Redshift subset query |
| /ventas | < 5s | < 1.5s | Redshift 6/12-month aggregation |
| /asalariados | < 5s | < 2s | Redshift + Smartsheet |
| /promotores | < 4s | < 2s | Zoho CRM + Smartsheet |
| /bingo | < 2s | < 1s | KV only |
| /accounts | < 2s | < 1s | KV user store |

### API Endpoint Targets

| Endpoint | Target | Cache TTL |
|---|---|---|
| GET /api/ventas/trends | < 4s cold, < 50ms warm | 30 min |
| GET /api/canales/mall/deals | < 5s cold, < 50ms warm | 30 min |
| GET /api/stip/shifts | < 3s | No cache (live) |
| GET /api/health | < 8s (runs 5 checks) | No cache |
| POST /api/upload | < 5s | N/A (write) |

### Notes
- Second visit should always be faster due to Redis caching
- Redshift connections use a pool of 5 max connections — avoid cold starts in production
- STIP (MySQL) does not use Redis cache; live query each time
- Webhook handlers must respond in < 3 seconds; heavy work must be async

---

## 5. Data Integrity Checks

### 5.1 Channel Classification (resolveCanal)

| Input shiftType | Expected Canal | Rule |
|---|---|---|
| "showroom" | excluded | Exact match (case-insensitive) |
| "meeting room" | excluded | Exact match |
| "reuniones" | excluded | Exact match |
| "media tour" | excluded | Exact match |
| "asalariados" | excluded | Exact match |
| "cambaceo" | cambaceo | Contains "cambaceo" |
| "canvaseo" | cambaceo | Contains "canvaseo" |
| "canvaceo" | cambaceo | Typo variant |
| "booth mall" | mall | Contains "booth mall" |
| "booth malls" | mall | Contains "booth mall" |
| "home depot" | mall | Contains "home depot" |
| anything else | independiente | Default fallback |

**Critical:** A shift classified as `excluded` must NEVER appear in employee summaries or channel metrics. This is enforced in `buildWeeklyReport` by the `if (canal === 'excluded') continue` guard.

### 5.2 Hours Formula

- `horasConACO` = sum of all **Completed** shift hours (including auto-clocked-out)
- `horasSinACO` = sum of **Completed** shifts where `autoClockedOut !== 'Yes'`
- Neither field counts Missed or Upcoming shifts
- `HOURS_THRESHOLD = 24.5` — employees below this value should show a warning

### 5.3 Date & Timezone

- All dates stored as `YYYY-MM-DD` strings; no timezone conversion
- `weekKey` format: `YYYY-MM-DD_YYYY-MM-DD` (Monday_Sunday)
- Redshift uses `CURRENT_DATE` in SQL — operates in UTC; verify this matches PR timezone context
- `isGracePeriod` compares month boundaries, not timestamps — no TZ risk

### 5.4 CDBG Date Logic

- CDBG deals use `installation_completion_date` (not `closing_date`) for month attribution
- All other pipelines use `closing_date`
- Verify in `getVentasFromRedshift` query: `CASE WHEN finance_company = 'CDBG' THEN installation_completion_date ELSE closing_date END`

### 5.5 Monthly Target Season Logic

- High season: April (4) through September (9) → target = 5
- Low season: October (10) through March (3) → target = 3
- Boundary: March = 3, April = 5 (no overlap)

### 5.6 Grace Period Logic

- New hire in month M has grace in month M and month M+1
- Month M+2 onward: grace period ends, standard targets apply
- `isGracePeriod(hireDate, month)` checks `check <= nextMonth` where `nextMonth = hireMonth + 1`

---

## 6. Edge Cases

### 6.1 Input Edge Cases

| Scenario | Expected Behavior |
|---|---|
| CSV with empty email column | Row included in channel metrics but NOT in employee list (sinAsignar++) |
| CSV with only header, no data rows | Returns empty employee and channel metrics |
| CSV with showroom-only rows | employeeCount = 0; channels show correct turnosCreados |
| shiftHours = "0:00" | parseHoursDecimal returns 0; employee still appears if they have other shifts |
| shiftHours with invalid format ("abc") | parseHoursDecimal returns 0; no crash |
| Date range inverted (from > to) | API should return empty array or 400; no database crash |
| weekKey with missing underscore | buildWeeklyReport sets from="", to="" gracefully |
| Month "2026-13" passed to getMonthlyTarget | Returns 3 (default low season) — month 13 is not 4-9 |
| isGracePeriod with future hire date | Returns true if check month is before or equal to nextMonth |

### 6.2 Infrastructure Edge Cases

| Scenario | Expected Behavior |
|---|---|
| Redshift is down | API returns 500 with code INTERNAL; health check shows redshift.status = "error" |
| Redis is down | API continues without cache; data fetched fresh; health check shows redis.status = "error" |
| STIP MySQL is down | /api/stip/shifts returns 500; health check shows stip.status = "error" |
| Zoho token expired | checkZohoTokenValid attempts refresh; if fails returns valid=false |
| Smartsheet cache missing (ttl = -2) | smartsheet.status = "error", cacheAge = "no cache" |
| Redis setex fails silently | API still returns data (cache miss, but data returned) |
| Large CSV (5000+ rows) | parseShifterCSV handles without timeout; API responds in < 5s |

### 6.3 Concurrency Edge Cases

| Scenario | Expected Behavior |
|---|---|
| Two admins upload same weekKey simultaneously | Second upload overwrites first (last-writer-wins in Redis) |
| Redis cache populated while request is in flight | Subsequent requests get cached version |
| Webhook fires while upload in progress | Webhook processes independently; no lock contention |

---

## 7. Regression Checklist

After any UI change to tables, forms, or export buttons, re-run:

### Export Functionality
- [ ] XLSX export from /horas nomina
- [ ] XLSX export from /canales/mall
- [ ] XLSX export from /asalariados
- [ ] CSV upload to /horas (verify parse still works after CSV column reorder)

### Chart Rendering
- [ ] Recharts bar charts render correctly after Tailwind upgrade
- [ ] Chart colors match `CHART_COLORS` array from design-tokens
- [ ] Charts responsive on mobile viewport (overflow-x-auto wrapper)

### Auth Flows
- [ ] NextAuth session cookie still set after Next.js upgrade
- [ ] Middleware redirect still fires for unauthenticated users
- [ ] Role check still works after adding new routes

### API Routes
- [ ] All routes respond with correct Content-Type: application/json
- [ ] Error responses always include `{ error: string, code: string }` shape
- [ ] Redis cache invalidation fires after CSV upload (`ventas:trends:6`, `ventas:trends:12`)

### Data Logic
- [ ] resolveCanal still maps all known shiftType values correctly
- [ ] buildWeeklyReport still excludes showroom from employees
- [ ] calcMonthMetrics still applies 0.5 weight to water/pps/asistidas
- [ ] isGracePeriod returns true for hire month and following month only
- [ ] pendingComunicado returns terminacion for >= 3 consecutive misses

---

## 8. Accessibility Checklist (WCAG AA)

### Keyboard Navigation
- [ ] All interactive elements (buttons, inputs, selects) reachable via Tab
- [ ] Modal dialogs trap focus while open and restore focus on close
- [ ] Dropdown menus closable with Escape key
- [ ] Table rows navigable with arrow keys (if interactive)
- [ ] Login form submittable with Enter key

### Screen Reader Support
- [ ] All images have descriptive `alt` attributes
- [ ] Chart elements have `aria-label` or visible text alternatives
- [ ] Icons-only buttons have `aria-label`
- [ ] Status badges have meaningful text (not just color)
- [ ] Modal dialogs have `role="dialog"` and `aria-labelledby`
- [ ] Form inputs have associated `<label>` elements

### Color & Contrast
- [ ] Text contrast ratio >= 4.5:1 (normal text) per WCAG AA
- [ ] Badge text contrast ratio >= 4.5:1 on colored backgrounds
- [ ] Error states indicated by more than just color (icon or text)
- [ ] Focus indicators visible (outline/ring) on all interactive elements

### Forms
- [ ] Required fields marked with `required` attribute and visual indicator
- [ ] Validation errors associated with their field via `aria-describedby`
- [ ] Success/error messages announced to screen readers via `role="alert"`

### Responsive & Zoom
- [ ] Page usable at 200% browser zoom without horizontal overflow
- [ ] Touch targets at least 44×44px on mobile viewports
- [ ] No content hidden by fixed headers at any zoom level

---

## 9. Test Infrastructure Notes

### Running Tests

```bash
# Unit + API tests (Vitest)
npm test                   # Run once
npm run test:watch         # Watch mode
npm run test:coverage      # Coverage report

# E2E tests (Playwright)
npm run test:e2e           # Headless
npm run test:e2e:ui        # Interactive UI mode
```

### Test File Locations

| Type | Location |
|---|---|
| Unit tests | `src/tests/unit/` |
| API route tests | `src/tests/api/` |
| E2E specs | `src/tests/e2e/` |
| Setup file | `src/tests/setup.ts` |
| Vitest config | `vitest.config.ts` |
| Playwright config | `playwright.config.ts` |

### Mocking Strategy

- External services (Redis, Redshift, STIP MySQL, Zoho, Smartsheet) are **always mocked** in unit/API tests
- E2E tests run against a live `localhost:3000` instance
- API route tests use `vi.mock()` at module level with `vi.fn()` stubs
- Dynamic imports are used in test bodies to ensure mocks are applied before module execution

### Known Limitations

1. **E2E tests require live app** — `npm run test:e2e` requires `npm run dev` or `npm start` running on port 3000
2. **Auth E2E tests** — most E2E tests are skipped (`test.skip`) until an auth fixture is implemented (e.g., `playwright/fixtures/auth.ts` that seeds a test session)
3. **Redshift-dependent API tests** — `/api/health` redshift check always returns `error` in test because `pg.Pool.connect()` is mocked to reject
4. **Module caching in API tests** — Vitest module cache can cause mock interference between test files; use `vi.clearAllMocks()` in `beforeEach`

### Next Steps to Improve Coverage

1. Add auth fixture to Playwright for authenticated E2E tests
2. Add `@vitest/coverage-v8` and set coverage threshold to 80%
3. Add snapshot tests for critical components (KPI cards, channel metric tables)
4. Add contract tests for Zoho webhook payload validation
5. Add load tests for `/api/upload` with large CSVs (k6 or Artillery)
