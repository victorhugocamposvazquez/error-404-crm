# Error 404 · Studio CRM — Guía de Colaboración para Agentes (Antigravity & Fable/Claude)

Este documento define las reglas compartidas de arquitectura, diseño y flujo de Git para que varios agentes puedan trabajar en paralelo sobre `error-404-crm` sin conflictos ni pérdida de coherencia visual.

## 1. Stack y Estructura
- **Framework**: Next.js 15 (App Router, React 19, TypeScript, Tailwind CSS v4).
- **Base de datos / Backend**: Supabase (Postgres + Auth + Realtime).
  - Esquema y políticas RLS: `supabase/migrations/` (fuente de verdad). Pruebas de permisos: `supabase/tests/`.
  - Clientes Supabase: `src/lib/supabase/client.ts` y `src/lib/supabase/server.ts`.
  - Estado de la app: `src/context/CrmContext.tsx`. Sin `.env.local` trabaja en local con datos de ejemplo; con Supabase, `src/components/auth/AuthGate.tsx` gestiona el acceso y `src/lib/data/` carga, guarda y escucha cambios.
- **Vistas** (`src/components/views/`): generales `InicioView` (Mi trabajo) y `MensajesView` (Bandeja); por división `CaptacionView` (Oportunidades), `ClientesView`, `ProyectosView` y `FormacionView`; del espacio `CatalogoView` y `EquipoView`.
- **Piezas de interfaz** (`src/components/ui/`): `kit.tsx` (listas agrupadas, menús, ficha, campos, diálogo), `status.tsx` (iconos y opciones de cada estado) y `Thread.tsx` (conversación). Alta rápida: `src/components/CreateDialog.tsx`.

## 2. Sistema de Diseño (OBLIGATORIO — No romper)
Interfaz **oscura por defecto, densa y casi monocroma**, en la línea de Linear y con identidad propia; el tema claro está a un clic. Lo pidió Hugo el 1 dic 2026 y sustituye al estilo editorial claro anterior.

- **Colores: solo tokens.** Se definen para los dos temas en `src/app/globals.css` y se usan como utilidades:
  - Fondos: `bg-canvas` (contenido), `bg-rail` (lateral), `bg-master` (listas), `bg-surface` (campos, fila seleccionada), `bg-hover` (al pasar o seleccionar).
  - Bordes: `border-line`, `border-line-subtle`, `border-line-strong`.
  - Texto: `text-ink`, `text-ink-2`, `text-ink-3`, `text-ink-4` (de más a menos peso).
  - Botón principal: `bg-btn text-btn-ink hover:bg-btn-hover` (invertido respecto al fondo).
  - **Prohibido** `bg-[#…]`, `text-[#…]`, `bg-white`, `text-white` y `bg-black/…`: se ven bien en un tema y rompen el otro. `pnpm test` lo comprueba. Única excepción: los puntos de estado.
- **El color es para los estados**: `ok`, `warn`, `info`, `violet` y `danger`, cada uno con su `-soft`. No hay color de acento: lo seleccionado es `bg-hover` + `text-ink`.
- **Tipografía**: Inter, una sola familia. Base `14px`; filas de lista `14px`; navegación `13.5px`; metadatos `12.5–13px`; título de vista `14px`; título de ficha `24px`. `tabular-nums` en importes y contadores.
- **Respiro** (lo pidió Hugo: nada apilado): filas de lista de `52px`, navegación de `36px`, cabeceras de `56px`, controles de `32px` (`h-8`). En las fichas, `64px` entre secciones y propiedades separadas. Radio `rounded-md`, divisores de `1px` y sin sombras salvo en lo que flota. Ante la duda, más aire.
- **Teclado**: `C` crear, `⌘K` buscar, `/` filtrar, `J`/`K` o flechas para moverse, `Intro` abrir, `Esc` volver y `?` ver los atajos. `G` y después una letra cambia de vista: I Mi trabajo, M Bandeja, C Oportunidades, L Clientes, P Proyectos, F Formación, T Catálogo, E Equipo.
- **Flujos** (los de Linear; lo pidió Hugo el 1 dic 2026):
  - **Lista → ficha.** Cada vista es una lista de filas de una línea, agrupadas por estado (`GroupedList`). Abrir un registro lleva a su ficha a página completa (`DetailPage`): contenido a la izquierda y propiedades a la derecha.
  - **Todo tiene enlace.** La ruta va en el hash (`#/d/<división>/<vista>/<id>`). Se navega con `openDetail`, `closeDetail` y `setActiveView`; el «atrás» es el del navegador.
  - **Crear rápido, completar después.** `C` abre `CreateDialog` con lo mínimo; el resto se rellena en la ficha.
  - **Editar en el sitio.** Las propiedades se cambian con `Menu` (flechas, Intro o el número de la opción) y los textos con `Field` y `Area`, que guardan al salir. No hay botón «Guardar».
  - **Teclado primero.** Toda acción nueva debe poder hacerse sin ratón.
- **Anti-patrones prohibidos**: paneles partidos o modales para ver o editar un registro; filas de varias líneas en las listas; cajas flotantes con sombra para listas o cifras; varias *pills* de color por fila.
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

## 8. Divisiones
- Una **división** es una línea de negocio (Inmobiliaria, Reformas, A medida). Cada oportunidad, cliente y proyecto lleva `divisionId`, y el lateral muestra cada división con sus Oportunidades, Clientes, Proyectos y Formación.
- `useScope()` (`src/components/views/scope.ts`) da la división en la que se está y filtra las listas. Mi trabajo y Bandeja muestran todas las divisiones.
- Lo que se crea desde una división nace en ella. Al ganar una oportunidad, el cliente y el proyecto heredan su división.
- **Formación** (`training_docs`): documentos por división y tipo (guion, objeciones, producto, proceso). La ficha de una oportunidad enlaza la formación de su división.
- Un espacio nuevo arranca con las tres divisiones por defecto (`DEFAULT_DIVISIONS` en `CrmContext`).
