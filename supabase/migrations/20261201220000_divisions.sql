-- ============================================================================
-- Divisiones (líneas de negocio) y su formación.
-- Cada oportunidad, cliente y proyecto pertenece a una división.
-- ============================================================================

create table if not exists public.divisions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  description text not null default '',
  tone text not null default 'muted' check (tone in ('info', 'violet', 'warn', 'ok', 'danger', 'muted')),
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_divisions_workspace_id on public.divisions(workspace_id);

create table if not exists public.training_docs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  division_id uuid not null references public.divisions(id) on delete cascade,
  title text not null default '',
  kind text not null default 'guion' check (kind in ('guion', 'objeciones', 'producto', 'proceso')),
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_training_docs_workspace_id on public.training_docs(workspace_id);
create index if not exists idx_training_docs_division_id on public.training_docs(division_id);

alter table public.clients add column if not exists division_id uuid references public.divisions(id) on delete set null;
alter table public.leads add column if not exists division_id uuid references public.divisions(id) on delete set null;
alter table public.projects add column if not exists division_id uuid references public.divisions(id) on delete set null;
create index if not exists idx_clients_division_id on public.clients(division_id);
create index if not exists idx_leads_division_id on public.leads(division_id);
create index if not exists idx_projects_division_id on public.projects(division_id);

alter table public.divisions enable row level security;
alter table public.training_docs enable row level security;

do $$
declare tbl text;
begin
  foreach tbl in array array['divisions', 'training_docs']
  loop
    execute format('create policy "%1$s_select" on public.%1$s for select to authenticated using (private.is_member(workspace_id))', tbl);
    execute format('create policy "%1$s_insert" on public.%1$s for insert to authenticated with check (private.is_member(workspace_id))', tbl);
    execute format('create policy "%1$s_update" on public.%1$s for update to authenticated using (private.is_member(workspace_id)) with check (private.is_member(workspace_id))', tbl);
    execute format('create policy "%1$s_delete" on public.%1$s for delete to authenticated using (private.is_member(workspace_id))', tbl);
  end loop;
end $$;

revoke all on public.divisions, public.training_docs from anon;
grant select, insert, update, delete on public.divisions, public.training_docs to authenticated;

do $$
declare tbl text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach tbl in array array['divisions', 'training_docs']
    loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = tbl
      ) then
        execute format('alter publication supabase_realtime add table public.%I', tbl);
      end if;
    end loop;
  end if;
end $$;
