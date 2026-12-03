-- ============================================================================
-- Error 404 · Módulo de Prospección de Leads Públicos (Multi-vertical)
-- Tablas: prospect_verticals, prospect_runs, prospects
-- ============================================================================

-- 1. VERTICALES / ICPs (Inmobiliarias y futuras verticales)
create table if not exists public.prospect_verticals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  slug text not null,
  name text not null,
  description text not null default '',
  osm_filters jsonb not null default '[]'::jsonb,
  search_keywords text[] not null default '{}',
  scoring_config jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (workspace_id, slug)
);

create index if not exists idx_prospect_verticals_workspace
  on public.prospect_verticals(workspace_id);

-- 2. EJECUCIONES DE BÚSQUEDA / ENRIQUECIMIENTO
create table if not exists public.prospect_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  vertical_id uuid not null references public.prospect_verticals(id) on delete cascade,
  location_query text not null,
  source text not null check (source in ('osm_overpass', 'web_search', 'web_enricher')),
  status text not null check (status in ('running', 'completed', 'failed')) default 'running',
  found_count integer not null default 0,
  new_count integer not null default 0,
  enriched_count integer not null default 0,
  error_message text,
  created_by uuid references public.workspace_members(id) on delete set null,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create index if not exists idx_prospect_runs_workspace_created
  on public.prospect_runs(workspace_id, created_at desc);
create index if not exists idx_prospect_runs_vertical_id
  on public.prospect_runs(vertical_id);

-- 3. POOL DE PROSPECTOS PÚBLICOS (SEPARADO DE leads)
create table if not exists public.prospects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  vertical_id uuid not null references public.prospect_verticals(id) on delete cascade,
  dedupe_key text not null,
  osm_id text,

  -- Identidad
  company_name text not null,
  legal_name text not null default '',
  cif text not null default '',

  -- Ubicación
  address text not null default '',
  city text not null default '',
  province text not null default '',
  postal_code text not null default '',
  country text not null default 'ES',
  lat double precision,
  lng double precision,

  -- Contacto
  website text not null default '',
  email text not null default '',
  email_mx_valid boolean,
  additional_emails text[] not null default '{}',
  phone text not null default '',
  whatsapp text not null default '',
  additional_phones text[] not null default '{}',

  -- Redes sociales
  instagram_url text not null default '',
  linkedin_url text not null default '',
  facebook_url text not null default '',
  other_socials jsonb not null default '{}'::jsonb,

  -- Inteligencia técnica, decisores y trazabilidad
  tech_signals jsonb not null default '{}'::jsonb,
  contacts jsonb not null default '[]'::jsonb,
  sources jsonb not null default '[]'::jsonb,

  -- Scoring y estado
  score integer not null default 0 check (score >= 0 and score <= 100),
  score_breakdown jsonb not null default '{}'::jsonb,
  status text not null check (
    status in ('raw', 'enriching', 'enriched', 'qualified', 'promoted', 'discarded', 'do_not_contact')
  ) default 'raw',
  promoted_lead_id uuid references public.leads(id) on delete set null,
  notes text not null default '',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, vertical_id, dedupe_key)
);

create index if not exists idx_prospects_workspace_vertical_status
  on public.prospects(workspace_id, vertical_id, status);
create index if not exists idx_prospects_workspace_score
  on public.prospects(workspace_id, score desc);
create index if not exists idx_prospects_workspace_city
  on public.prospects(workspace_id, lower(city));
create index if not exists idx_prospects_promoted_lead_id
  on public.prospects(promoted_lead_id)
  where promoted_lead_id is not null;

-- Trigger updated_at
drop trigger if exists trg_touch_updated_at on public.prospects;
create trigger trg_touch_updated_at
  before update on public.prospects
  for each row execute function private.touch_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.prospect_verticals enable row level security;
alter table public.prospect_runs enable row level security;
alter table public.prospects enable row level security;

do $$
declare tbl text;
begin
  foreach tbl in array array['prospect_verticals', 'prospect_runs', 'prospects']
  loop
    execute format('create policy "%1$s_select" on public.%1$s for select to authenticated using (private.is_member(workspace_id))', tbl);
    execute format('create policy "%1$s_insert" on public.%1$s for insert to authenticated with check (private.is_member(workspace_id))', tbl);
    execute format('create policy "%1$s_update" on public.%1$s for update to authenticated using (private.is_member(workspace_id)) with check (private.is_member(workspace_id))', tbl);
    execute format('create policy "%1$s_delete" on public.%1$s for delete to authenticated using (private.is_member(workspace_id))', tbl);
  end loop;
end $$;

-- Permisos explícitos (nada para anon)
revoke all on public.prospect_verticals, public.prospect_runs, public.prospects from anon;
grant select, insert, update, delete on
  public.prospect_verticals, public.prospect_runs, public.prospects
  to authenticated;

-- Realtime
do $$
declare tbl text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach tbl in array array['prospect_verticals', 'prospect_runs', 'prospects']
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
