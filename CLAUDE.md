# Windmar Command Puerto Rico

## Project Overview
Sales force management dashboard for Windmar Solar's Puerto Rico division.
Modeled after the existing Florida dashboard (Windmar Command v2.0 at solarcommand-app.vercel.app).
Data flows from Zoho CRM (Florida data) via webhooks into Supabase, then rendered in a Next.js dashboard.

## Architecture
```
Zoho CRM (source of truth) → Webhooks → Next.js API Routes → Supabase PostgreSQL → Dashboard UI
```
- Zoho CRM fires webhooks on deal/lead/user create/update/delete
- API routes validate, transform, and upsert data into Supabase
- Frontend reads exclusively from Supabase (NEVER from Zoho directly)
- Supabase Realtime powers live updates (especially Leaderboard)
- Supabase Row Level Security enforces role-based access

## Tech Stack
- **Framework:** Next.js 14+ (App Router), TypeScript strict mode
- **UI:** Tailwind CSS + shadcn/ui + Lucide React icons
- **Database:** Supabase (PostgreSQL + Auth + Realtime + RLS + Storage)
- **ORM:** Prisma (for schema management and type generation)
- **Server State:** TanStack Query (React Query)
- **Client State:** Zustand
- **Tables:** TanStack Table
- **Charts:** Recharts
- **Drag & Drop:** @dnd-kit (Pipeline Kanban)
- **Forms:** React Hook Form + Zod
- **Deployment:** Vercel

## Scope — Phase 1
**IN SCOPE:**
- Dashboard (home with KPIs, upcoming installs, needs attention)
- Sales: Pipeline (Kanban), Deals (table), Closing Hub (contracts/tools)
- Commissions (tracking, overrides, chargebacks, upcoming payments)
- Leads (management, filters, calendar, CSV export)
- Roofing (claims, quotes)
- **LEADERBOARD** (rankings, podium, real-time) — THIS IS PRIORITY #1

**OUT OF SCOPE (Phase 2):**
- Canvassing (Map, Blitz Challenge)
- Store (Merch)
- Sol AI (Chatbot)
- Team (Report Card, Team View, Recruitment, Reporting)
- Admin Panel (KPI Tracker, Permit Sync, Claims AI)
- Profile

## Priority Order
1. LEADERBOARD — the crown jewel, highest value, build first
2. Dashboard home — KPIs and overview
3. Sales > Deals — the data backbone
4. Commissions — money tracking
5. Sales > Pipeline — visual Kanban
6. Leads — lead management
7. Sales > Closing Hub — contracts and tools
8. Roofing — claims and quotes

## Puerto Rico Context
- Utility company: LUMA Energy (not FPL/Duke)
- Permit authority: OGPE (Oficina de Gerencia de Permisos)
- Locations: 78 municipios (not counties)
- Bilingual: Spanish primary, English secondary
- Phone area codes: 787, 939
- Zip codes: 00600-00988
- Currency: USD

## Conventions
- TypeScript strict mode, no `any` types
- Server components by default, `"use client"` only when necessary
- Zod validation on all API inputs AND form submissions
- Every table must have Supabase RLS policies
- All Zoho-synced tables include `zoho_id TEXT UNIQUE` column
- Consistent error responses: `{ error: string, code: string }`
- Conventional commits: `feat:`, `fix:`, `chore:`, `test:`
- Every route group has `loading.tsx` and `error.tsx`

## Key Design Decisions
- Zoho is source of truth — Supabase data always yields to Zoho on conflict
- Leaderboard uses a PostgreSQL materialized view for performance
- Commissions are calculated server-side and stored (not computed on-the-fly)
- Webhook handlers must respond in < 3 seconds (heavy work runs async)
- All monetary values displayed as USD formatted ($X,XXX.XX)
