# Timeline: 2 Semanas — Windmar Command PR

## Pre-requisitos (Dia 0 — TU haces esto manualmente)
- [ ] Crear repo en GitHub
- [ ] Crear proyecto en Supabase (obtener URL + keys)
- [ ] Crear proyecto en Vercel (conectar a repo)
- [ ] Obtener Google Maps API key (si se necesita para direcciones)
- [ ] Tener credenciales de Zoho CRM API (client ID, secret, refresh token)
- [ ] Configurar .env.local con todas las variables

## SEMANA 1: Fundacion + Leaderboard

### Dia 1-2: Setup + Schema
| Agente | Tarea |
|--------|-------|
| Backend Lead | Inicializar Next.js + Prisma + Supabase. Crear todas las tablas, indexes, RLS policies, materialized view del leaderboard. Seed data de PR. |
| Frontend Lead | Instalar dependencias (shadcn/ui, tailwind, tanstack, etc). Crear layout global: sidebar con navegacion, header, routing de todas las paginas. |
| Sync Engineer | Descubrir campos de Zoho CRM (getFields, getModules, getUsers). Documentar field mapping real. Crear estructura de webhook handlers. |
| QA Engineer | Configurar Vitest + Playwright + GitHub Actions. Crear test infrastructure. Pre-commit hooks con Husky. |

### Dia 3-4: Leaderboard (Sprint 1)
| Agente | Tarea |
|--------|-------|
| Backend Lead | API de Leaderboard: /api/leaderboard (rankings), /api/leaderboard/podium (top 3). Query optimizado sobre materialized view. |
| Frontend Lead | ★ Leaderboard page completa: podium con animaciones, ranking table, metric tabs, month/source filters, individual/team toggle. |
| Sync Engineer | Implementar webhook handler de deals. Primera sincronizacion Zoho → Supabase. Verificar datos llegan correctos. |
| QA Engineer | Tests de commission calculation engine. Tests de leaderboard accuracy (totals, sort, ties). |

### Dia 5: Leaderboard (Sprint 2) + Dashboard
| Agente | Tarea |
|--------|-------|
| Backend Lead | Dashboard APIs: /stats, /upcoming-installs, /needs-attention. Commission calculation engine. |
| Frontend Lead | Conectar Leaderboard a Supabase Realtime. Pulir animaciones. Comenzar Dashboard home page (KPIs, installs, attention). |
| Sync Engineer | Webhook handler de leads. Webhook handler de users. Probar full pipeline end-to-end. |
| QA Engineer | E2E tests del Leaderboard (Playwright). Data integrity tests (Zoho sync). |

## SEMANA 2: Features Restantes + Polish

### Dia 6-7: Sales + Commissions
| Agente | Tarea |
|--------|-------|
| Backend Lead | Sales APIs: pipeline, deals (paginated+filtered), deals/[id], pipeline/move. Commissions APIs: list, summary, upcoming. |
| Frontend Lead | Sales > Deals table (TanStack Table, filters, search, pagination). Sales > Pipeline Kanban (@dnd-kit). Commissions page completa. |
| Sync Engineer | Commission sync webhook. DocuSign integration (Closing Hub). Nightly full sync job. |
| QA Engineer | Tests de deals table, pipeline, commissions. Auth/RBAC tests. |

### Dia 8-9: Leads + Roofing + Closing Hub
| Agente | Tarea |
|--------|-------|
| Backend Lead | Leads APIs (CRUD, stats, calendar, export CSV). Roofing APIs (claims, quotes). Search API global. |
| Frontend Lead | Leads page (cards, filters, calendar, CSV export). Roofing pages. Closing Hub. Search modal (Cmd+K). |
| Sync Engineer | Lead sync webhook. Sync monitoring page (/admin/sync-status). Error retry logic. |
| QA Engineer | Leads tests, CSV export test, E2E full suite. Security audit checklist. |

### Dia 10: Polish + Deploy
| Agente | Tarea |
|--------|-------|
| Backend Lead | Performance optimization: query tuning, caching. Fix any bugs from QA. |
| Frontend Lead | Responsive design pass (mobile/tablet). Loading states, error states. Final UI polish. |
| Sync Engineer | Verify all webhook pipelines stable. Document Zoho webhook setup steps for client. |
| QA Engineer | Final E2E run. Lighthouse audit. Performance checks. Security checklist sign-off. |

## Entregables por Semana

### Fin de Semana 1:
- ✅ Leaderboard COMPLETO y funcional (el feature estrella)
- ✅ Dashboard home con KPIs
- ✅ Pipeline Zoho → Supabase operativo
- ✅ Auth con roles funcionando
- ✅ CI/CD pipeline activo

### Fin de Semana 2:
- ✅ Sales (Pipeline + Deals + Closing Hub)
- ✅ Commissions (tracking + overrides + chargebacks)
- ✅ Leads (management + calendar + export)
- ✅ Roofing (claims + quotes)
- ✅ Global search
- ✅ Full test suite passing
- ✅ Production deployed en Vercel

## Dependencia Critica: Configuracion de Zoho Webhooks
Angel (o admin de Zoho) debe configurar los webhooks en Zoho CRM manualmente
en el Dia 2-3. El Sync Engineer proporcionara las URLs exactas y los campos
requeridos. Sin esto, no hay data que mostrar.
