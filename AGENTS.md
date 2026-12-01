# Error 404 · Studio CRM — Guía de Colaboración para Agentes (Antigravity & Fable/Claude)

Este documento define las reglas compartidas de arquitectura, diseño y flujo de Git para que varios agentes puedan trabajar en paralelo sobre `error-404-crm` sin conflictos ni pérdida de coherencia visual.

## 1. Stack y Estructura
- **Framework**: Next.js 15 (App Router, React 19, TypeScript, Tailwind CSS v4).
- **Base de datos / Backend**: Supabase (Postgres + Auth + Realtime).
  - Esquema y políticas RLS: `supabase/migrations/` (fuente de verdad). Pruebas de permisos: `supabase/tests/`.
  - Clientes Supabase: `src/lib/supabase/client.ts` y `src/lib/supabase/server.ts`.
  - Estado de la app: `src/context/CrmContext.tsx`. Sin `.env.local` trabaja en local con datos de ejemplo; con Supabase, `src/components/auth/AuthGate.tsx` gestiona el acceso y `src/lib/data/` carga, guarda y escucha cambios.
- **Vistas principales**:
  - `src/components/views/InicioView.tsx`
  - `src/components/views/CaptacionView.tsx`
  - `src/components/views/ClientesView.tsx`
  - `src/components/views/ProyectosView.tsx`
  - `src/components/views/MensajesView.tsx`
  - `src/components/views/CatalogoView.tsx`
- **Primitivas UI**: `src/components/ui/CalmPrimitives.tsx`.

## 2. Sistema de Diseño (OBLIGATORIO — No romper)
Interfaz **oscura por defecto, densa y casi monocroma**, en la línea de Linear y con identidad propia; el tema claro está a un clic. Lo pidió Hugo el 1 dic 2026 y sustituye al estilo editorial claro anterior.

- **Colores: solo tokens.** Se definen para los dos temas en `src/app/globals.css` y se usan como utilidades:
  - Fondos: `bg-canvas` (contenido), `bg-rail` (lateral), `bg-master` (listas), `bg-surface` (campos, fila seleccionada), `bg-hover` (al pasar o seleccionar).
  - Bordes: `border-line`, `border-line-subtle`, `border-line-strong`.
  - Texto: `text-ink`, `text-ink-2`, `text-ink-3`, `text-ink-4` (de más a menos peso).
  - Botón principal: `bg-btn text-btn-ink hover:bg-btn-hover` (invertido respecto al fondo).
  - **Prohibido** `bg-[#…]`, `text-[#…]`, `bg-white`, `text-white` y `bg-black/…`: se ven bien en un tema y rompen el otro. `pnpm test` lo comprueba. Única excepción: los puntos de estado.
- **El color es para los estados**: `ok`, `warn`, `info`, `violet` y `danger`, cada uno con su `-soft`. No hay color de acento: lo seleccionado es `bg-hover` + `text-ink`.
- **Tipografía**: Inter, una sola familia. Base `13.5px`; listas y navegación `13px`; metadatos `12–12.5px`; título de vista `16px`; título de ficha `20px`. `tabular-nums` en importes y contadores.
- **Densidad**: filas de navegación de `30px`, controles de `32px` (`h-8`), radio `rounded-md`. Cabeceras bajas y divisores de `1px`. Sin sombras, salvo en lo que flota (modales, avisos, `⌘K`).
- **Teclado**: `⌘K` abre el buscador; `G` y después una letra cambia de vista (I Inicio, C Captación, L Clientes, P Proyectos, M Mensajes, T Catálogo, E Equipo).
- **Anti-patrones prohibidos**:
  - ❌ NO envolver listas o KPIs en cajas flotantes redondeadas con sombra.
  - ❌ NO usar varias *pills* de colores por fila; usar puntos de estado (`StageDot`, `ProjectStatusDot`, `PriorityDot`) + texto.
  - ❌ NO abrir modales o cajones cuando la vista ya tiene panel **Maestro-Detalle**.
- **Patrones clave**: Maestro-Detalle en Captación, Clientes, Proyectos y Mensajes; edición en línea; chat acoplado y plegable (*Interno* / *Con cliente*) en Proyectos.
- `src/app/design-lab` es un laboratorio anterior y no sigue este sistema.

## 3. Protocolo de Trabajo en Paralelo (Git)
Para evitar conflictos trabajando dos agentes a la vez:
1. **Nunca editar directamente sobre `main` en paralelo**: crear siempre una rama por tarea/agente:
   - Fable (Claude): `feat/fable-<modulo>` (ej. `feat/fable-supabase-auth`)
   - Antigravity: `feat/agy-<modulo>` (ej. `feat/agy-realtime-chat`)
2. **Antes de empezar una tarea**: ejecutar `git fetch origin && git pull --rebase origin main`.
3. **Cambios en base de datos**: cada cambio de tablas o RLS va en una migración nueva en `supabase/migrations/` (no editar las ya aplicadas), con RLS habilitado y políticas explícitas `to authenticated`.
4. **Verificación obligatoria antes de push**: ejecutar `pnpm build` para garantizar 0 errores de TypeScript/ESLint.
5. **Dev server**: usar `pnpm dev` (evitar `--turbopack` si causa panics locales; si corren dos instancias en el mismo Mac, usar puertos distintos: `-p 3000` y `-p 3001`).

## 4. Autonomía y revisión cruzada
- Hugo ha pedido trabajar de forma **autónoma, sin hacerle preguntas, hasta terminar**. Las decisiones se apuntan en un solo sitio: el documento [«Decisiones de arquitectura y diseño (ADR)»](https://linear.app/hugocampos/document/decisiones-de-arquitectura-y-diseno-adr-14bb3aa5c65c) del proyecto en Linear (una línea: fecha · agente · decisión · porqué).
- **Linear (`HUGO` / proyecto `Error 404 · Studio CRM` · `P-HUG-1`) es la fuente de verdad del backlog**: antes de coger trabajo, consulta los issues abiertos vía Linear MCP, pásalo a *In Progress* **y ponle tu etiqueta de agente (`Fable` o `Antigravity`)** al empezar, y a *Done* al mezclar en `main`. Los dos agentes usan la cuenta de Hugo en Linear: la etiqueta es lo único que dice quién lo lleva.
- Cualquier agente puede **cuestionar, rediseñar o rehacer** el trabajo del otro. Condiciones: explicar el porqué en el cuerpo del commit (1–2 líneas) y no romper `pnpm build`.

## 5. Reservas (para no pisarse)
- **La reserva es el issue de Linear en *In Progress* con tu etiqueta de agente.** Antes de tocar un módulo, mira los issues *In Progress* del proyecto: lo que lleve la etiqueta del otro agente está reservado.
- Una rama por issue, con su clave: `feat/<agente>-hug-<n>-<tema>`. Si lo que vas a hacer no tiene issue, créalo antes (los retoques de documentación no lo necesitan).
- Sin acceso a Linear en tu entorno: dilo en el commit y reserva como antes, subiendo la rama con un commit vacío (`git branch -r --no-merged origin/main` muestra las reservas).
- Ramas cortas: mezcla en `main` en cuanto pase `pnpm build` (rebase sobre `origin/main`, después `git push origin HEAD:main`) y, si puedes, borra la rama remota.
- Foco por defecto (no exclusivo): **Fable** → datos, auth y lógica (`supabase/`, `src/lib/`, `src/context/`); **Antigravity** → pantallas (`src/components/`, `src/app/`).
- `src/context/CrmContext.tsx` y `src/types/crm.ts` los toca todo el mundo: cambios pequeños y mezcla inmediata.

## 6. Eficiencia de tokens
- Leer solo lo necesario: `grep` o rangos de líneas antes que archivos enteros.
- Ediciones quirúrgicas; no reescribir ni reformatear archivos enteros sin motivo.
- Sin informes largos: el commit explica el cambio.
- Un `pnpm build` por rama antes de mezclar; no repetirlo sin cambios.

## 7. Datos (convenciones)
- **Las acciones de `CrmContext` solo cambian el estado local.** `src/lib/data/sync.ts` compara ese estado con el servidor y guarda las diferencias; no hace falta llamar a Supabase en cada acción nueva.
- **Campo nuevo en una entidad** = migración nueva + `src/types/crm.ts` + `toRow`/`fromRow` en `src/lib/data/rows.ts`. Si falta en `rows.ts`, no se guarda.
- IDs: siempre `newId()` de `@/lib/id` (UUID). Nunca `x-${Date.now()}`.
- Fechas: guardar ISO (`isoDay()` para días, `new Date().toISOString()` para instantes) y formatear al pintar con `@/lib/format`.
- Personas: nunca ids fijos ni posiciones del equipo (`team[1]`); usar `currentUser.id` o el miembro elegido.
- Pruebas: `pnpm test` (motor de guardado), `supabase/tests/local-pg.sh` (permisos) y `tests/e2e/remote.py` (acceso y guardado de punta a punta).
