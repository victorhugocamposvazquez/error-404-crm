#!/usr/bin/env bash
# Prueba local de la migración y de los permisos (RLS) en un Postgres desechable.
# Uso: sudo supabase/tests/local-pg.sh   (necesita Postgres 16 instalado; no toca Supabase)
set -euo pipefail
B=/usr/lib/postgresql/16/bin; D=/tmp/pgtest; P=54329
if [ ! -d "$D" ]; then
  install -d -o postgres -g postgres "$D"
  su postgres -c "$B/initdb -D $D -A trust -U postgres >/dev/null"
fi
su postgres -c "$B/pg_ctl -D $D -o '-p $P -c listen_addresses=localhost' -w -l $D/log start >/dev/null" || true
PSQL="psql -h localhost -p $P -U postgres -v ON_ERROR_STOP=1 -q"
$PSQL -d postgres -c "drop database if exists crm" -c "create database crm"
$PSQL -d crm <<'SQL'
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end $$;
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
create publication supabase_realtime;
SQL
for f in "$(dirname "$0")"/../migrations/*.sql; do $PSQL -d crm -f "$f"; done
$PSQL -d crm -f "$(dirname "$0")/rls.sql" 2>&1 | grep -E "ok |FALLO|ERROR|TODAS"

