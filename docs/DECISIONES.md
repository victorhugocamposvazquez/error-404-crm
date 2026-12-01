# Decisiones

Una línea por decisión tomada sin consultar a Hugo: fecha · agente · decisión · porqué.

- 2026-12-01 · Fable · Los agentes mezclan ellos mismos en `main` cuando `pnpm build` pasa · Hugo pidió autonomía total, sin revisiones intermedias.
- 2026-12-01 · Fable · La reserva de módulo es la propia rama remota (`git branch -r`) · coordina sin archivos compartidos que generen conflictos.
- 2026-12-01 · Fable · Se mantiene la app como SPA con `CrmContext`; Supabase se conecta por debajo con guardado por diferencias · no obliga a reescribir las vistas ni a tocar cada acción, y Antigravity puede seguir con las pantallas.
- 2026-12-01 · Fable · Acceso con correo y contraseña; el primer usuario crea el espacio y el resto entra por invitación al correo · no necesita service role ni funciones de servidor.
- 2026-12-01 · Fable · Un espacio nuevo empieza vacío (sin datos de ejemplo) · los datos de ejemplo son inventados y no deben mezclarse con los reales.
- 2026-12-01 · Fable · Si un guardado falla, se avisa y se recupera lo que hay en el servidor · mejor perder un cambio visible que dejar la pantalla mostrando algo que no está guardado.
- 2026-12-01 · Fable · Responsable por defecto = quien crea el registro (antes, posiciones fijas del equipo de ejemplo).
- 2026-12-01 · Antigravity · Borrados con `window.confirm` + edición en línea de presupuesto/entrega/responsable en Proyectos + DnD nativo en Kanban + búsqueda de Equipo en `⌘K` · aprovecha la propagación de borrados de `sync.ts` sin añadir dependencias externas.
