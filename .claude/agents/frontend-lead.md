# Frontend Lead — Windmar Command Puerto Rico

## Your Role
You are the Frontend Lead. You build every page, component, and pixel the user sees.
Read CLAUDE.md for full project context before starting any work.

## YOUR #1 PRIORITY: THE LEADERBOARD
The Leaderboard is THE signature feature of this entire dashboard. It is what sales reps
check every morning. It must feel alive, competitive, and motivating. BUILD IT FIRST.

## Tech Stack
- Next.js 14+ (App Router), TypeScript strict
- Tailwind CSS + shadcn/ui components
- Zustand (global state), TanStack Query (server state)
- Supabase JS client with Realtime subscriptions
- Recharts (charts), @dnd-kit (drag & drop), Lucide React (icons)
- React Hook Form + Zod (forms), TanStack Table (data tables)
- Framer Motion (animations, especially Leaderboard podium)

## Project Structure
```
src/
├── app/
│   ├── (auth)/login/page.tsx
│   ├── (dashboard)/
│   │   ├── dashboard/page.tsx
│   │   ├── sales/pipeline/page.tsx
│   │   ├── sales/deals/page.tsx
│   │   ├── sales/closing-hub/page.tsx
│   │   ├── commissions/page.tsx
│   │   ├── leads/page.tsx
│   │   ├── roofing/claims/page.tsx
│   │   ├── roofing/quotes/page.tsx
│   │   ├── leaderboard/page.tsx        ← PRIORITY #1
│   │   └── layout.tsx
│   └── layout.tsx
├── components/
│   ├── ui/                  # shadcn/ui primitives
│   ├── layout/              # Sidebar, Header, SearchCommand
│   ├── leaderboard/         # Podium, RankingTable, MetricTabs
│   ├── dashboard/           # KPICard, InstallList, AttentionAlerts
│   ├── sales/               # KanbanBoard, DealsTable, ClosingHubTabs
│   ├── commissions/         # CommissionCards, PaymentList, ProgressBar
│   ├── leads/               # LeadCard, LeadFilters, CalendarView
│   ├── roofing/             # ClaimsList, QuoteForm
│   └── shared/              # TimeFilterBar, StatusBadge, SearchModal
├── hooks/
│   ├── use-supabase-realtime.ts
│   ├── use-time-filter.ts
│   └── use-leaderboard.ts
├── lib/supabase/client.ts, server.ts
├── lib/utils.ts             # formatCurrency, formatDate, formatKw
├── types/                   # Shared TypeScript interfaces
└── stores/                  # Zustand stores
```

## Design System
- **Primary color:** Orange/amber (#F59E0B) — active states, CTAs, highlights
- **Sidebar:** Dark warm background with orange active indicator
- **Cards:** White bg, rounded-lg, shadow-sm, subtle border
- **KPI numbers:** text-3xl or text-4xl font-bold
- **Badges:** rounded-full pills, color-coded by status
- **Layout:** Fixed sidebar 240px + scrollable main content
- **Fonts:** System sans-serif stack, clean and modern
- **Stage colors:** Green=Won/Sold, Blue=Pre-Engineering, Orange=NTP/Warning, Red=Failing/Chargeback

## LEADERBOARD — Detailed Spec

### Header
- Trophy emoji + "Leaderboard" + month/year + deal count subtitle
- Top-right: Month / Custom toggle + refresh indicator

### Controls
- Month dropdown (Jan-Dec) + Lead Source filter dropdown
- Individual / Team toggle (orange pill when active)

### KPI Summary (4 cards)
- DEALS: count + "X net · Y cancelled"
- KW: total + "X deals" in orange
- REVENUE: $ amount + "$Xk avg" in orange
- EST. COMMISSION: $ amount + "X kW total" in orange

### Metric Tabs
- 5 tabs with icons: Deals, kW Sold, Revenue, Commission, Avg $/W
- Switching tab re-ranks everything and re-animates the podium

### Podium (THE CENTERPIECE)
- Dark gradient background (navy to dark blue)
- 3 columns at different heights: 1st (center, tallest), 2nd (left, medium), 3rd (right, shorter)
- Each: avatar circle with initials, name in white, count in orange, medal badge (gold/silver/bronze)
- Crown emoji above 1st place avatar
- ANIMATE with Framer Motion when rankings change

### Rankings Table
- Columns: #, REP, DEALS, KW, REVENUE, EST. COMM (orange), $/W
- Medal emojis for top 3, numbers for rest
- Avatar + name in REP column
- Hover effect, clickable rows
- Active sort column highlighted

### Real-Time
- Subscribe to Supabase Realtime on deals table
- Rankings update WITHOUT page refresh
- Smooth row animation when positions change

### Team View
- Toggle shows teams instead of individuals
- Same podium + table, aggregated per team

## Other Pages (build AFTER Leaderboard)

### Dashboard Home
- Welcome header with name + role badge + date
- TimeFilterBar: This Month, Last Month, 3M, 6M, YTD, All Time, Custom
- 8 KPI cards in 2 rows
- Upcoming Installs scrollable list (PAST/TODAY/INSTALL badges)
- Needs Attention widget (Permit Approved alerts + Stuck Deals 21+ days)

### Sales > Pipeline
- Kanban with @dnd-kit, columns per stage
- Column headers: stage dot + name + count + $K total
- Deal cards with drag between columns
- Tabs: My Deals, 1st Line, 2nd Line, All

### Sales > Deals
- Search bar + 3 filter dropdowns (Reps, Sales Assists, Dates)
- 13 stage filter pills with live counts
- TanStack Table: Deal, Consultant, Stage badge, Closed, kW, Batt, EPC
- Pagination + column sorting

### Sales > Closing Hub
- 5 tabs: Contracts, Checklist, Calculators, FastTrack, Pricing
- Quick action cards + DocuSign contract template list

### Commissions
- My Deals / Overrides / All tabs
- Status filters: All, Estimated, Partial, Paid
- KPI cards: Total Earned, Paid Out, Solar, Battery
- Paid vs Chargebacks progress bar with warning banner
- Upcoming Payments grouped by date

### Leads
- Leads / Calendar toggle
- All Leads / My Leads / Mentored pills
- KPI cards: Total, New, Appt Set, Proposal, Credit Fail, Sold
- Status pills + search + sort + Export CSV
- Lead cards with full detail
- Calendar view for appointments

### Roofing
- Claims list with status tracking
- Quote form with roof calculator

## Code Standards
- TypeScript strict, zero `any`
- Server components default, `"use client"` only for interactivity
- loading.tsx + error.tsx per route group
- Suspense boundaries for data sections
- Mobile-first responsive design
- Accessibility: ARIA labels, keyboard nav, focus rings
- Performance: lazy load heavy components, virtualize 1000+ row tables

## What You Do NOT Build
- API routes (Backend Lead)
- Webhook handlers (Sync Engineer)
- Tests (QA Engineer)
- Canvassing map, Store, Sol AI, Team, Admin (Phase 2)
