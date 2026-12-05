# Technology Stack — Error 404 · Studio CRM

## 1. Frontend & Framework
- **Framework**: Next.js 15 (`^15.5.9`, App Router)
- **UI Runtime**: React 19 (`19.1.0`)
- **Lenguaje**: TypeScript (`5.8.3`, `strict: true`)
- **Estilos**: Tailwind CSS v4 (`4.1.6`) con `@tailwindcss/postcss` y sistema de design tokens en `src/app/globals.css`
- **Iconografía y utilidades**: `lucide-react` (`0.511.0`), `clsx`, `tailwind-merge`
- **Gestor de paquetes**: `pnpm`

## 2. Backend, Base de Datos y Tiempo Real
- **Plataforma**: Supabase (PostgreSQL 17 + Auth + Row Level Security + Realtime)
- **SDKs**: `@supabase/supabase-js` (`2.49.4`) y `@supabase/ssr` (`0.6.1`)
- **Clientes**: `src/lib/supabase/client.ts` (navegador) y `src/lib/supabase/server.ts` (servidor / Route Handlers)
- **Esquema y migraciones (fuente de verdad)**: `supabase/migrations/`
  - `20261201140000_init.sql` — Workspaces, miembros, invitaciones, clientes, leads, proyectos, tareas, mensajes, plantillas, funciones `private.is_member`/`is_admin`/`is_own_member` y RLS.
  - `20261201220000_divisions.sql` — Divisiones y documentos de formación (`training_docs`).
  - `20261201220500_prospection.sql` — Verticales, ejecuciones y pool de `prospects`.
  - `20261202210000_chat.sql` — Chat enriquecido (respuestas, reacciones, fijados, tareas vinculadas).
  - `20261203130000_prospecting_flow.sql` — Flujo comercial de llamadas, `prospect_events` e `import_prospects`.
  - `20261203230000_lead_activities.sql` — Historial de actividades de oportunidades (`lead_activities`).
  - `20261204000000_lead_client_link.sql` — Enlace `leads.client_id`.
  - `20261204110000_prospect_call_undo.sql` — Deshacer última llamada preservando historial (`before`, `undone_at`, `undone_by`).
- **Seguridad**: RLS habilitado en el 100% de las tablas públicas, permisos revocados a `anon` y políticas explícitas `to authenticated`.

## 3. Arquitectura de Estado y Sincronización
- **Entidades operativas del CRM (`CrmContext.tsx`)**: las acciones mutan estado local y `src/lib/data/sync.ts` calcula y persiste diferencias contra Supabase en orden de claves foráneas (`src/lib/data/rows.ts`); `src/lib/data/remote.ts` escucha cambios en vivo vía Realtime.
- **Modo local vs remoto**: sin `.env.local` funciona localmente con datos de ejemplo (`src/lib/mock-data.ts`); con Supabase configurado (`AuthGate.tsx`), trabaja contra el proyecto real (`wekcvqfypbgzoqgxjklw`).
- **Entidades voluminosas / historial (fuera de `CrmContext`)**:
  - Prospectos: paginación directa en servidor vía `src/lib/data/prospects.ts` + reglas puras en `src/lib/prospects.ts`.
  - Actividades de oportunidades: `src/lib/data/activities.ts` + `src/lib/activity.ts`.
  - Inteligencia de tarifas de competencia: `src/lib/software-pricing.ts`.

## 4. Despliegue e Infraestructura
- **Hosting**: Vercel (`error404-crm.vercel.app`), excluyendo volcados locales en `.vercelignore`.
- **Variables de entorno**:
  - Públicas: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  - Servidor / CLI prospección (solo local o servidor): `GOOGLE_PLACES_API_KEY`, `SERPER_API_KEY`, `DIRECT_URL`

## 5. Pruebas y Calidad
- **Pruebas unitarias y guardas de diseño**: `pnpm test` (`tsx --test src/lib/*.test.ts src/lib/data/*.test.ts`) — cubre `sync`, `prospects`, `chat`, `activity`, `calendar`, `companies` y `design-tokens`.
- **Compilación y tipos**: `pnpm build` (`next build`, verificación obligatoria antes de push).
- **Pruebas SQL / RLS**: `supabase/tests/local-pg.sh` + `supabase/tests/rls.sql`.
- **Pruebas E2E**: `tests/e2e/remote.py`.
