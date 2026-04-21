# Prompts de Arranque — Copia y Pega en Claude Code

## PASO 1: Inicializar el Proyecto (ejecutar primero, una sola vez)

```
Lee CLAUDE.md y todos los archivos en docs/ para entender el proyecto completo. Inicializa un proyecto Next.js 14 con App Router y TypeScript strict mode. Instala y configura: Tailwind CSS, shadcn/ui, @supabase/supabase-js, @tanstack/react-query, @tanstack/react-table, zustand, recharts, @dnd-kit/core, @dnd-kit/sortable, react-hook-form, zod, lucide-react, framer-motion, y prisma. Crea la estructura de carpetas src/app y src/components como indica el frontend-lead en .claude/agents/. No construyas paginas todavia, solo el scaffolding inicial.
```

---

## PASO 2: Activar cada agente (ejecutar en paralelo)

### Backend Lead — Ejecutar primero
```
@backend-lead Lee tu prompt en .claude/agents/backend-lead.md y el CLAUDE.md en la raiz. Revisa los docs/ para contexto del dashboard de Florida. Tu primera tarea: crea el schema completo de Supabase con Prisma — todas las tablas (users, teams, leads, deals, commissions, roof_claims, roof_quotes, sync_log), todos los indexes, las RLS policies, la materialized view leaderboard_stats, y la funcion refresh_leaderboard(). Crea el seed de datos realistas de Puerto Rico. Despues, implementa la API del Leaderboard que es la prioridad #1.
```

### Frontend Lead — Ejecutar cuando el backend tenga el schema
```
@frontend-lead Lee tu prompt en .claude/agents/frontend-lead.md y el CLAUDE.md en la raiz. Revisa los docs/ para ver las especificaciones del dashboard de Florida. Tu primera tarea — y la mas importante de todo el proyecto — es construir el LEADERBOARD completo: podio visual con animaciones en Framer Motion, ranking table, metric tabs (Deals, kW, Revenue, Commission, $/W), filtros de mes y lead source, toggle individual/team, y conexion a Supabase Realtime para actualizaciones en vivo. Hazlo excepcional. Despues, construye el Dashboard home y el layout global con sidebar.
```

### Sync & Integrations — Ejecutar en paralelo con backend
```
@sync-integrations Lee tu prompt en .claude/agents/sync-integrations.md y el CLAUDE.md en la raiz. Tu primera tarea: descubre los campos reales del Zoho CRM del cliente usando las herramientas de Zoho (getFields para Deals, Leads, Contacts; getModules; getUsers). Documenta el field mapping real en src/lib/zoho/field-map.ts. Luego implementa los webhook handlers para deals, leads, y users con validacion de firma, mapping de campos, upsert a Supabase, y logging en sync_log. Asegurate de que cada handler responda en menos de 3 segundos.
```

### QA Engineer — Ejecutar en paralelo con todos
```
@qa-engineer Lee tu prompt en .claude/agents/qa-engineer.md y el CLAUDE.md en la raiz. Configura toda la infraestructura de testing: Vitest para unit tests, Playwright para E2E, GitHub Actions para CI/CD, y Husky con lint-staged para pre-commit hooks. Despues, escribe los tests P0 de data integrity (webhook validation, stage mappings, commission calculations, leaderboard accuracy) y los tests P1 del Leaderboard (ranking logic, podium, filters, edge cases).
```

---

## PASO 3: Semana 2 — Features restantes

### Deals + Pipeline + Commissions
```
@frontend-lead Ahora construye: Sales > Deals (tabla con TanStack Table, busqueda, filtros por stage con conteo, paginacion), Sales > Pipeline (Kanban con @dnd-kit, drag and drop entre stages), y la pagina de Commissions completa (KPI cards, progress bar paid vs chargebacks, upcoming payments).

@backend-lead Implementa las APIs de Sales (pipeline, deals con paginacion y filtros, move stage) y Commissions (list, summary, upcoming payments). Asegurate que el commission calculation engine este completo con los tiers de solar, battery flat rate, overrides, y chargebacks.
```

### Leads + Roofing + Closing Hub
```
@frontend-lead Construye: Leads (cards, filtros por status, calendar view, export CSV), Roofing (claims list, quote form), Sales > Closing Hub (tabs de Contracts/Checklist/Calculators/FastTrack/Pricing), y el Search modal global (Cmd+K).

@backend-lead Implementa las APIs restantes: leads (CRUD, stats, calendar, export CSV), roofing (claims, quotes), y global search.
```

### QA Final
```
@qa-engineer Ejecuta la suite completa de tests. Haz un Lighthouse audit (target: Performance > 90, Accessibility > 95). Verifica el security checklist completo. Reporta cualquier bug encontrado para que los otros agentes lo corrijan.
```

---

## TIPS

- Si un agente se pierde o se desvía, recuérdale: "Lee tu prompt en .claude/agents/ y sigue las instrucciones"
- Si hay un bug, dile al QA: "Encontré un bug en [describir]. Crea un test que lo reproduzca y reporta al agente responsable"
- Para verificar progreso: "Muéstrame el estado actual del proyecto — qué páginas están funcionales y cuáles faltan"
- Si necesitas cambiar algo: "Lee el Windmar-Command-...md en docs/ para ver la especificación original de [feature] y ajusta"
