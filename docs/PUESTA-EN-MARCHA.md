# Puesta en marcha con datos reales

Sin configurar nada, la app funciona en local con datos de ejemplo. Para usarla de verdad:

1. **Crear un proyecto en Supabase** (región de la UE).
2. **Aplicar las migraciones** de `supabase/migrations/`, en orden (SQL Editor, o `supabase db push` con la CLI).
3. **Auth → URL Configuration**: poner como *Site URL* el dominio de producción y añadir `http://localhost:3000` a *Redirect URLs* (los usan los correos de confirmación y de cambio de contraseña).
4. **Variables de entorno**, en `.env.local` y en Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
5. **Entrar**: la primera persona crea su cuenta y el espacio de la empresa; al resto se le invita desde **Equipo** y entra con ese mismo correo.

Cualquiera puede crear una cuenta, pero solo ve su propio espacio: nadie entra en el vuestro sin invitación.

## Cómo se ha probado

| Qué | Cómo | Estado |
|---|---|---|
| Permisos (RLS), alta, invitaciones y divisiones en SQL | `supabase/tests/local-pg.sh` contra Postgres 16 local | 23 comprobaciones OK |
| Motor de guardado y guarda de colores | `pnpm test` | 8 pruebas OK |
| Acceso, alta rápida, fichas, divisiones, formación, error e invitación | `tests/e2e/remote.py` con backend simulado | 24 comprobaciones OK |
| API real de Supabase, tiempo real y correos | — | **Sin probar: falta un proyecto** |
