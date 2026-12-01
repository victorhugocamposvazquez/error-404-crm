# Puesta en marcha con datos reales

Sin configurar nada, la app funciona en local con datos de ejemplo. Para usarla de verdad:

1. **Crear un proyecto en Supabase** (región de la UE).
2. **Aplicar la migración** `supabase/migrations/20261201140000_init.sql` (SQL Editor, o `supabase db push` con la CLI).
3. **Auth → URL Configuration**: poner como *Site URL* el dominio de producción y añadir `http://localhost:3000` a *Redirect URLs* (los usan los correos de confirmación y de cambio de contraseña).
4. **Variables de entorno**, en `.env.local` y en Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
5. **Entrar**: la primera persona crea su cuenta y el espacio de la empresa; al resto se le invita desde **Equipo** y entra con ese mismo correo.

Cualquiera puede crear una cuenta, pero solo ve su propio espacio: nadie entra en el vuestro sin invitación.

## Cómo se ha probado

| Qué | Cómo | Estado |
|---|---|---|
| Permisos (RLS), alta e invitaciones en SQL | `supabase/tests/local-pg.sh` contra Postgres 16 local | 21 comprobaciones OK |
| Motor de guardado | `pnpm test` | 7 pruebas OK |
| Acceso, guardado, recarga, error, invitación | `tests/e2e/remote.py` con backend simulado | 21 comprobaciones OK |
| API real de Supabase, tiempo real y correos | — | **Sin probar: falta un proyecto** |
