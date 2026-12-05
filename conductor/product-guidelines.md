# Product Guidelines — Error 404 · Studio CRM

Estas directrices consolidan el sistema visual, el tono y los patrones UX obligatorios definidos en `AGENTS.md` §2 para mantener coherencia total entre escritorio y móvil.

## 1. Principios de Diseño Visual
- **Claro por defecto, oscuro a un clic**: tarjetas blancas (`bg-surface`) sobre lienzo gris suave (`bg-canvas`), tipografía amplia y aire entre bloques.
- **Solo tokens CSS (`src/app/globals.css`)**:
  - Fondos: `bg-canvas`, `bg-rail`, `bg-surface`, `bg-hover`.
  - Texto: `text-ink`, `text-ink-2`, `text-ink-3`, `text-ink-4`.
  - Botones: primario `bg-btn text-btn-ink hover:bg-btn-hover`; acción que hace avanzar el trabajo (llamar, confirmar) `bg-action text-action-ink hover:bg-action-hover` (`<Btn variant="action">`).
  - División activa: `bg-div`, `text-div-on`, `bg-div-soft`, `text-div-ink`, `border-div-line` (controlados por `data-div` en la raíz).
  - **Prohibido**: colores hex fijos (`bg-[#…]`, `text-[#…]`), `bg-white`, `text-white` y `bg-black/…` en componentes de producto (vigilado por `src/lib/design-tokens.test.ts` en `pnpm test`). Única excepción: puntos de estado.
- **Sombra, no borde**: separar superficies del fondo con `shadow-sm`, `shadow-card`, `shadow-raised`, `shadow-pop` y `shadow-up`. Usar `border-line-subtle` únicamente como divisor interno entre filas o secciones dentro de una misma tarjeta. Los campos van rellenos (`bg-hover`) con aro al enfocar (`focus:ring-2 focus:ring-line-strong`).
- **Tres únicos usos del color**:
  1. Estados semánticos (`ok`, `warn`, `info`, `violet`, `danger` y sus `-soft`).
  2. Acción principal (`action`).
  3. División activa (`div`).

## 2. Tipografía, Escala y Legibilidad
- **Fuente**: Figtree.
- **Tamaños**: base `15px`; título de vista `26–30px`; filas `14.5px` con segunda línea `13.5px`; nunca por debajo de `12.5px`.
- **Números**: usar siempre `tabular-nums` en importes, notas, contadores y paginación.
- **Formato**: importes con `formatCurrency` y fechas con `formatDateES`.
- **Ergonomía**: controles de `40px` (`h-10`), navegación de `44px`, filas mínimas de `56px`, radio `10px` en controles y `rounded-2xl` en tarjetas.

## 3. Patrones de Interacción y Navegación
- **Ventana lateral deslizante (`SlideOver` en `src/components/ui/kit.tsx`)**:
  - Todas las fichas de detalle (Prospectos, Empresas, Oportunidades, Proyectos y Formación) se abren como ventana lateral flotante de derecha a izquierda (~50% de pantalla en escritorio, 100% en móvil), renderizada en `document.body` vía `createPortal` para no desplazar ni colapsar el contenido de fondo.
- **Paginación numerada (`Pagination` en `src/components/ui/kit.tsx`)**:
  - Listados voluminosos (como Prospectos) muestran paginación numerada real al pie (`Mostrando X–Y de Z · Página N de M`).
- **Fechas**: prohibido `<input type="date">` nativo (vigilado por `pnpm test`). Usar `DateField`, `Calendar` y `TimeChips` de `src/components/ui/dates.tsx`.
- **Capas y tecla `Esc`**: toda capa flotante (menú, diálogo, popover, `SlideOver`) registra `useOverlay` para que `Esc` cierre únicamente la capa superior.
- **Globos**: usar `Popover` (`src/components/ui/Popover.tsx`) para explicaciones y selectores auxiliares.
- **Chat**: estilo WhatsApp (`.chat-wall`, mensajes propios a la derecha en `bg-bubble`, ajenos a la izquierda, enviar en `bg-action`). Cualquier enlace dentro del chat abre `Peek` sin sacar al usuario de la conversación.

## 4. Paridad Móvil (`390px`)
- Todo debe funcionar a `390px` sin desbordes ni recortes innecesarios.
- Barra superior con selector de división (`MobileTopBar`) y barra inferior fija (`MobileTabs`).
- En móvil, `ViewHeader` no repite la división y mantiene acciones en la línea del título; las pestañas colapsan a desplegable salvo filas cortas (`collapse={false}`).
- Toda acción lleva texto visible comprensible sin aprender atajos (prohibidos botones solo-icono salvo la excepción aprobada del conmutador Tablero/Lista en Oportunidades).

## 5. Voz y Copy (Español)
- Español claro, directo y operativo, orientado a acción diaria (ej. «Pasar a oportunidad», «No contesta», «Volver a llamar mañana»).
- Sin jerga técnica expuesta al usuario comercial (ej. la nota 0–100 se explica como **prioridad de llamada**, nunca como «score algorítmico»).
