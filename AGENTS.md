# Error 404 · Studio CRM — Guía de Colaboración para Agentes (Antigravity & Fable/Claude)

Este documento define las reglas compartidas de arquitectura, diseño y flujo de Git para que varios agentes puedan trabajar en paralelo sobre `error-404-crm` sin conflictos ni pérdida de coherencia visual.

## 1. Stack y Estructura
- **Framework**: Next.js 15 (App Router, React 19, TypeScript, Tailwind CSS v4).
- **Base de datos / Backend**: Supabase (Postgres + Auth + Realtime).
  - Esquema y políticas RLS: `supabase/migrations/` (fuente de verdad). Pruebas de permisos: `supabase/tests/`.
  - Clientes Supabase: `src/lib/supabase/client.ts` y `src/lib/supabase/server.ts`.
  - Estado de la app: `src/context/CrmContext.tsx`. En desarrollo, sin `.env.local` trabaja con datos de ejemplo; lo que se despliega usa el Supabase del CRM, cuyos dos valores públicos están en `.env.production` (para construir con datos de ejemplo: `NEXT_PUBLIC_SUPABASE_URL= pnpm build`); con Supabase, `src/components/auth/AuthGate.tsx` gestiona el acceso y `src/lib/data/` carga, guarda y escucha cambios.
- **Vistas** (`src/components/views/`): `InicioView` (Hoy), `CaptacionView` (Oportunidades), `ClientesView`, `ProyectosView`, `MensajesView` (Chat) y `FormacionView`; del espacio `CatalogoView` y `EquipoView`.
- **Navegación** (`src/components/layout/Sidebar.tsx`): `Sidebar` (escritorio), `MobileTopBar` y `MobileTabs` (móvil) y el selector de división, que va siempre arriba.
- **Piezas de interfaz** (`src/components/ui/`): `kit.tsx` (cabeceras, listas agrupadas, menús, ficha, campos, diálogo), `status.tsx` (iconos y opciones de cada estado) y `Thread.tsx` (conversación con el cliente). Alta rápida: `src/components/CreateDialog.tsx`.
- **Chat de equipo** (`src/components/chat/`): un chat por proyecto (canal `interno`). `Conversation` (mensajes, respuestas, reacciones, fijados, avisos y tarea desde un mensaje), `Composer` (`@` nombra, `#` enlaza, `/` da órdenes), `ContextPanel` (cliente, proyecto, tareas, equipo y fijados) y `useChats` (chats con lo sin leer). Las reglas sin interfaz están en `src/lib/chat.ts`, con sus pruebas.

## 2. Sistema de Diseño (OBLIGATORIO — No romper)
Interfaz **clara por defecto: tarjetas blancas sobre fondo gris suave, letra grande y aire**; el tema oscuro está a un clic. Lo pidió Hugo el 2 dic 2026 (HUG-20) tras comparar tres direcciones en un lienzo, y sustituye al estilo oscuro, denso y casi monocromo anterior. Referencia visual: https://claude.ai/artifact/VJuCvw1mwRaMg7u5QUf6BF#page-unificada

- **Colores: solo tokens.** Se definen para los dos temas en `src/app/globals.css` y se usan como utilidades:
  - Fondos: `bg-canvas` (página), `bg-rail` (menú), `bg-surface` (tarjetas, campos), `bg-hover` (al pasar o seleccionar).
  - **Sombra, no borde**: una superficie se separa del fondo con sombra. `shadow-sm` (botones, campos, fichas pequeñas), `shadow-card` (tarjetas y paneles), `shadow-raised` (al pasar, barras flotantes), `shadow-pop` (menús y diálogos) y `shadow-up` (barras pegadas abajo). En el tema oscuro esas mismas sombras son una línea fina, así que no hay que añadir nada. Los campos de formulario van rellenos (`bg-hover`) y con aro al enfocar (`focus:ring-2 focus:ring-line-strong`), sin borde.
  - Líneas: solo `border-line-subtle` para separar filas o secciones dentro de una misma tarjeta. No uses `border border-line` para dibujar el contorno de una tarjeta, un botón o un campo.
  - Texto: `text-ink`, `text-ink-2`, `text-ink-3`, `text-ink-4` (de más a menos peso; todos pasan contraste sobre blanco).
  - Botón principal: `bg-btn text-btn-ink hover:bg-btn-hover`. Acción que hace avanzar el trabajo (llamar, confirmar): `bg-action text-action-ink hover:bg-action-hover` (`<Btn variant="action">`).
  - División: `bg-div text-div-on` (sólido), `bg-div-soft`, `text-div-ink`, `border-div-line`. Toman el color de la división en la que se está (`data-div` en la raíz, `CrmWorkspace`).
  - **Prohibido** `bg-[#…]`, `text-[#…]`, `bg-white`, `text-white` y `bg-black/…`: se ven bien en un tema y rompen el otro. `pnpm test` lo comprueba. Única excepción: los puntos de estado.
- **El color tiene tres usos y ninguno más**: estados (`ok`, `warn`, `info`, `violet`, `danger`, cada uno con su `-soft`), la acción principal (`action`) y la división (`div`, para el menú, lo seleccionado y el nombre de la división).
- **Tipografía**: Figtree. Base `15px`; título de vista `26–30px`; filas `14.5px` con segunda línea de `13.5px`; nada por debajo de `12.5px`. `tabular-nums` en importes y contadores.
- **Tamaños**: controles de `40px` (`h-10`), navegación de `44px`, filas de `56px` como mínimo. Radio de `10px` en controles y `rounded-2xl` en tarjetas. Las listas y las fichas van dentro de tarjetas, no a sangre.
- **Móvil igual que escritorio**: todo tiene que funcionar a `390px`. Barra superior con la división y barra inferior con las cinco secciones; las filas ocultan lo secundario (`hidden sm:block`); las fichas apilan las propiedades debajo. Comprueba las dos anchuras antes de mezclar.
  - **En el móvil, lo que cabe en una línea va en una línea** (sin apretar: el aire entre bloques se mantiene). La cabecera (`ViewHeader`) no repite la división, que ya se lee en la barra de arriba, y pone las acciones en la línea del título; si la vista tiene buscador, pásalo en `search` y comparte línea con los botones, que llevan el nombre corto («Nueva», no «Nueva empresa»). Las pestañas (`Tabs`) en el móvil son un desplegable con la elegida y su número, al lado del título; solo las filas cortas (dos opciones, o dentro de una ficha) quedan a la vista con `collapse={false}` y se deslizan si no caben. En una fila, lo secundario baja a la segunda línea o se apila a la derecha antes que recortar el nombre; un texto que no cabe salta de línea (`Area oneLine`), no se corta. A un botón se le acorta el texto, pero no se le quita: el botón que es solo un icono sigue prohibido. Única excepción (decisión de Hugo): el selector de vista Tablero/Lista de Oportunidades, que en el móvil enseña los dos iconos a la vez con el elegido marcado. Oportunidades abre en Tablero y recuerda la última vista de cada uno.
- **Navegación**: un solo menú (Hoy, Oportunidades, Clientes, Proyectos y Chat; en «Más», Formación, Catálogo y Equipo). La división va siempre arriba, en el mismo sitio, y se conserva al cambiar de vista.
- **Que se entienda sin aprender nada**: toda acción tiene un botón visible con texto; los estados llevan su nombre, no solo un icono; importes con `formatCurrency` y fechas con `formatDateES`. Los atajos de teclado (`C`, `⌘K`, `/`, `J`/`K`, `G` + letra, `?`) siguen, pero como extra.
- **Flujos**: lista → ficha con enlace propio (`#/d/<división>/<vista>/<id>`, con `openDetail`, `closeDetail` y `setActiveView`); crear rápido con `CreateDialog` y completar en la ficha; editar en el sitio con `Menu`, `Field` y `Area`, que guardan al salir.
- **Anti-patrones prohibidos**: acciones o estados que solo son un icono; una acción destructiva como único botón visible; importes o fechas sin formato; pantallas que no caben en móvil; color sin significado.
- `src/app/design-lab` es un laboratorio anterior y no sigue este sistema.
- **Fechas:** nunca el calendario del navegador (`<input type="date">` y parecidos; lo vigila `pnpm test`). Usa `DateField` (botón que abre el mes entero, con atajos «Hoy», «Mañana», «En una semana»), o `Calendar` + `TimeChips` si hace falta la hora, de `src/components/ui/dates.tsx`.
- **Esc cierra solo lo de encima.** Todo lo que se abre sobre la página (menú, diálogo, globo, ventana lateral) llama a `useOverlay`, que devuelve si es lo último abierto; quien escuche Esc lo comprueba antes de cerrarse.
- **Globos:** lo que se abre junto a un botón sin ser un menú (una explicación, un calendario, el detalle de una nota) usa `Popover` (`src/components/ui/Popover.tsx`): se queda dentro de la pantalla y se cierra con Esc o pulsando fuera.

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
- Una **división** es una línea de negocio (Inmobiliaria, Reformas, A medida). Cada oportunidad, cliente y proyecto lleva `divisionId`. Se elige arriba del menú y todo lo que se ve es de esa división; «Todas las divisiones» lo junta. La app recuerda la última en la que se estuvo.
- `useScope()` (`src/components/views/scope.ts`) da la división en la que se está y filtra las listas, también en Hoy y en Chat. Cada vista pasa su nombre a `ViewHeader` (`scope`).
- Lo que se crea desde una división nace en ella. Al ganar una oportunidad, el cliente y el proyecto heredan su división.
- **Formación** (`training_docs`): documentos por división y tipo (guion, objeciones, producto, proceso). La ficha de una oportunidad enlaza la formación de su división.
- Un espacio nuevo arranca con las tres divisiones por defecto (`DEFAULT_DIVISIONS` en `CrmContext`).

## 9. Chat de equipo

- En el texto de un mensaje, una persona nombrada es `@[Nombre](m:id)` y una ficha enlazada `#[Título](c|p|t|l:id)` (cliente, proyecto, tarea, oportunidad). Se pintan con `MessageBody`; para vistas previas, `plainText()`.
- El equipo de un proyecto es quien lo lleva, `memberIds` y quien tiene tareas en él (`teamOf`). La vista Chat enseña los proyectos en cuyo equipo estoy; Dirección los ve todos.
- Los cambios de estado, las tareas completadas y las órdenes dejan un aviso en el chat (`kind: "system"`, con `postChatNotice`). Los avisos no cuentan como sin leer.
- Se ve como WhatsApp: fondo de garabatos (`.chat-wall`), mis mensajes a la derecha en verde suave (`bg-bubble`), los del resto a la izquierda en blanco con su nombre en color, la hora dentro del globo y enviar en verde (`bg-action`). Los colores del chat salen de `--bubble` y `--action`, no de la división.
- Nada de lo que se pulsa en el chat te saca de él: una ficha enlazada, una tarea o un acceso directo de la cabecera (cliente, llamar, proyecto, fijado) abren una vista rápida (`Peek.tsx`): columna en pantallas anchas, cajón en medianas y hoja inferior en el móvil. Dentro de un `PeekProvider` usa `usePeek().open()`; `openDetail` queda solo para «Abrir ficha».
- Una tarea creada en el chat se pinta como tarjeta (`TaskCard`), y `noticeOf()` decide qué aviso es. Las acciones de un mensaje van al lado del globo (o flotando sobre él si la conversación es estrecha); en pantallas táctiles, tocar un mensaje las abre en una hoja inferior.
- Lo leído se guarda por persona en este navegador (`chatReads`), no en el servidor.
- En Supabase, un mensaje ajeno solo admite cambiar `reactions`, `pinned` y `task_id` (lo garantiza un disparador), y los mensajes se actualizan con `UPDATE`, nunca con upsert.

## 10. Prospección

- Un prospecto es una empresa captada a la que aún no se le ha vendido nada (tabla `prospects`, la rellena el motor de captura). Son decenas de miles: **no** van en `CrmContext`; se piden por páginas con `createProspectsApi(remoteSession)` (`src/lib/data/prospects.ts`), que sin Supabase trabaja en memoria con empresas inventadas.
- Las reglas viven en `src/lib/prospects.ts`, sin interfaz y con pruebas: leer el fichero de captura (`parseCapture`), filtrar (`matches`), qué pasa tras cada llamada (`applyOutcome`) y la cola del día (`inQueue`, `sortQueue`).
- `status` es el de la captura hasta que una llamada lo cierra (`promoted`, `discarded`, `do_not_contact`). El estado de trabajo que ve la gente (sin llamar, en seguimiento…) se deduce con `workState()` de `status` y `attempts`; no se guarda.
- Cada llamada es un `applyOutcome` + una fila en `prospect_events` (historial: solo se añade, nunca se edita). «No contesta» reprograma solo; quien llama a una empresa sin dueño se la queda. «Interesada» crea la oportunidad (`leadFromProspect`) y enlaza `promoted_lead_id`.
- Las empresas se suben desde la app (Prospección → Subir empresas) con la función `import_prospects`: volver a subir actualiza la captura sin tocar llamadas, reparto ni notas.
- Vertical ↔ división por el nombre (`inmobiliarias` ↔ «Inmobiliaria»): en una división se ve su vertical; en «Todas», todo.
- La nota (0–100) es la **prioridad de llamada**: se llama a todas y la nota decide el orden; no se usa para descartar ni se explica como «merece o no la pena». La calcula el motor de captura sumando tres partes con tope (`SCORE_PARTS`: contacto 40, presencia 25, oportunidad 35). Toda nota es un botón (`ScoreButton`) que enseña de dónde sale; la «i» junto al filtro (`ScoreHelp`) explica qué es. El CSV de la captura no trae ese detalle: se sube el JSON.
- La ficha (`ProspectCard`) se abre al lado de la lista con `ProspectPane` (columna, cajón u hoja inferior), igual en Prospección y en la cola de llamadas de Hoy. Los enlaces que vienen de la captura pasan por `safeUrl`.
- En Empresas, la pestaña «Prospectos» es la misma base, la misma lista por páginas (`useProspectList` + `Pagination`) y la misma ficha (`ProspectCard`) que Prospección, limitada a las que siguen abiertas. No hay otra lista ni otra ficha de prospectos: lo nuevo se añade a estas.
- El fichero de la captura contiene toda la base: no va al repositorio ni a `public/`.

- **Deshacer una llamada**: el historial no se borra. La última llamada que sigue en pie se puede deshacer (`undoableCall`, `undoCallPatch`): la empresa vuelve a como estaba (cada llamada guarda esa foto en `prospect_events.before`) y la llamada queda tachada con quién y cuándo (`undone_at`, `undone_by`). Las deshechas no cuentan en Medición. Si era «Interesada», se pregunta si borrar la oportunidad que creó.

## 11. Actividad de las oportunidades
- Llamadas, correos, reuniones y notas de una oportunidad van a la tabla `lead_activities` (historial: se añade, no se edita ni se borra). Acceso con `createActivitiesApi(remoteSession)` (`src/lib/data/activities.ts`) y los ganchos `useLeadActivities` / `useLogActivity`; sin Supabase se quedan en el navegador.
- Todo lo que sea «algo pasó con esta empresa» se apunta ahí (o en `prospect_events` si aún es prospecto), no en `localStorage` ni en las notas.

## 12. Empresas
- Una oportunidad pertenece a una empresa por identificador: `lead.clientId` (`leads.client_id`). Se rellena al convertirla en cliente y al crearla desde la ficha de la empresa. El nombre solo se compara para las anteriores al enlace y para no dar de alta la misma empresa dos veces (`src/lib/companies.ts`: `leadsOfClient`, `clientForLead`, `sameCompany`).
- Convertir una oportunidad de una empresa que ya es cliente crea el proyecto, no otro cliente.
- Contacto y acciones (llamar, WhatsApp, correo) van arriba en las fichas, con `ContactActions`.
