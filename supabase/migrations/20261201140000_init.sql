-- ============================================================================
-- Error 404 · CRM & Operativa — Esquema Postgres para Supabase
-- Incluye: Workspaces, Miembros, Leads (Captación), Clientes, Proyectos,
-- Tareas, Catálogo de CRMs/Plantillas y Chats Contextuales (Realtime).
-- ============================================================================

create extension if not exists "pgcrypto";

-- Esquema no expuesto por la API: funciones auxiliares de permisos.
create schema if not exists private;

-- 1. WORKSPACES & MIEMBROS
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  role text not null check (role in ('admin', 'comercial', 'pm', 'dev')) default 'comercial',
  avatar_initials text not null default 'US',
  role_label text not null default '',
  avatar_bg text not null default '#EFEAE2',
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create index if not exists idx_workspace_members_user_id on public.workspace_members(user_id);
create index if not exists idx_workspace_members_workspace_id on public.workspace_members(workspace_id);

-- 2. CLIENTES
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  company_name text not null,
  contact_name text not null,
  email text not null,
  phone text,
  sector text,
  status text not null check (status in ('activo', 'onboarding', 'pausado')) default 'activo',
  health text not null check (health in ('excelente', 'atencion', 'riesgo')) default 'excelente',
  owner_id uuid references public.workspace_members(id) on delete set null,
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_clients_workspace_id on public.clients(workspace_id);
create index if not exists idx_clients_owner_id on public.clients(owner_id);

-- 3. CAPTACIÓN / LEADS
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  company_name text not null,
  contact_name text not null,
  email text not null,
  phone text,
  service_type text not null check (service_type in ('crm_medida', 'crm_producto', 'proyecto_digital')),
  stage text not null check (stage in ('nuevo', 'contactado', 'discovery', 'propuesta', 'ganado', 'perdido')) default 'nuevo',
  estimated_value numeric(12, 2) not null default 0,
  source text not null default 'Web',
  owner_id uuid references public.workspace_members(id) on delete set null,
  next_follow_up date,
  next_action text default '',
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_leads_workspace_stage on public.leads(workspace_id, stage);
create index if not exists idx_leads_owner_id on public.leads(owner_id);
create index if not exists idx_leads_next_follow_up on public.leads(next_follow_up);

-- 4. CATÁLOGO DE CRMS YA CREADOS Y PLANTILLAS
create table if not exists public.crm_templates (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  service_type text not null check (service_type in ('crm_medida', 'crm_producto', 'proyecto_digital')),
  tagline text not null,
  description text not null,
  setup_days integer not null default 14,
  base_price numeric(12, 2) not null default 0,
  features jsonb not null default '[]'::jsonb,
  default_tasks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_crm_templates_workspace_id on public.crm_templates(workspace_id);

-- 5. PROYECTOS
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  template_id uuid references public.crm_templates(id) on delete set null,
  name text not null,
  service_type text not null check (service_type in ('crm_medida', 'crm_producto', 'proyecto_digital')),
  status text not null check (status in ('planificacion', 'en_curso', 'revision', 'entregado', 'pausado')) default 'en_curso',
  budget numeric(12, 2) not null default 0,
  start_date date,
  target_date date,
  owner_id uuid references public.workspace_members(id) on delete set null,
  summary text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_workspace_id on public.projects(workspace_id);
create index if not exists idx_projects_client_id on public.projects(client_id);
create index if not exists idx_projects_owner_id on public.projects(owner_id);

-- 6. TAREAS
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  title text not null,
  description text default '',
  status text not null check (status in ('pendiente', 'en_progreso', 'en_revision', 'hecho')) default 'pendiente',
  priority text not null check (priority in ('baja', 'media', 'alta')) default 'media',
  assignee_id uuid references public.workspace_members(id) on delete set null,
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tasks_workspace_status on public.tasks(workspace_id, status);
create index if not exists idx_tasks_project_id on public.tasks(project_id);
create index if not exists idx_tasks_assignee_id on public.tasks(assignee_id);

-- 7. MENSAJES / CHATS CONTEXTUALES (POR PROYECTO O CLIENTE, INTERNO O CON CLIENTE)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  entity_type text not null check (entity_type in ('project', 'client')),
  entity_id uuid not null,
  channel text not null check (channel in ('interno', 'cliente')) default 'interno',
  sender_id uuid references public.workspace_members(id) on delete set null,
  sender_name text not null,
  sender_role text not null default 'Equipo',
  is_client_author boolean not null default false,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_entity on public.messages(workspace_id, entity_type, entity_id, channel, created_at);

create index if not exists idx_messages_sender_id on public.messages(sender_id);
create index if not exists idx_projects_template_id on public.projects(template_id);

-- 8. INVITACIONES: un admin apunta un correo; al entrar esa persona se une sola.
create table if not exists public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin', 'comercial', 'pm', 'dev')) default 'comercial',
  created_at timestamptz not null default now()
);
create unique index if not exists idx_workspace_invites_unique
  on public.workspace_invites(workspace_id, lower(email));

-- ============================================================================
-- FUNCIONES AUXILIARES
-- ============================================================================
-- SECURITY DEFINER: consultan workspace_members sin pasar por su propia RLS.
-- (Una política sobre workspace_members que se consulta a sí misma da
--  "infinite recursion detected in policy".)
create or replace function private.is_member(ws uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = ws and wm.user_id = (select auth.uid())
  );
$$;

create or replace function private.is_admin(ws uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = ws and wm.user_id = (select auth.uid()) and wm.role = 'admin'
  );
$$;

create or replace function private.is_own_member(member uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workspace_members wm
    where wm.id = member and wm.user_id = (select auth.uid())
  );
$$;

create or replace function private.initials(full_name text)
returns text language sql immutable set search_path = '' as $$
  select coalesce(nullif(upper(
    left(split_part(btrim(full_name), ' ', 1), 1) ||
    left(split_part(btrim(full_name), ' ', 2), 1)
  ), ''), 'US');
$$;

create or replace function private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare tbl text;
begin
  foreach tbl in array array['clients', 'leads', 'projects', 'tasks']
  loop
    execute format('drop trigger if exists trg_touch_updated_at on public.%I', tbl);
    execute format(
      'create trigger trg_touch_updated_at before update on public.%I
       for each row execute function private.touch_updated_at()', tbl);
  end loop;
end $$;

-- Alta: crea el workspace y deja a quien lo crea como admin.
create or replace function public.create_workspace(p_name text, p_full_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
  v_ws uuid;
begin
  if v_uid is null then
    raise exception 'No autenticado';
  end if;
  if coalesce(btrim(p_name), '') = '' or coalesce(btrim(p_full_name), '') = '' then
    raise exception 'Nombre obligatorio';
  end if;
  select u.email into v_email from auth.users u where u.id = v_uid;

  insert into public.workspaces (name, slug)
  values (
    btrim(p_name),
    btrim(lower(regexp_replace(p_name, '[^a-zA-Z0-9]+', '-', 'g')), '-')
      || '-' || substr(gen_random_uuid()::text, 1, 6)
  )
  returning id into v_ws;

  insert into public.workspace_members
    (workspace_id, user_id, full_name, email, role, avatar_initials, role_label)
  values
    (v_ws, v_uid, btrim(p_full_name), coalesce(v_email, ''), 'admin',
     private.initials(p_full_name), 'Dirección');

  return v_ws;
end $$;

-- Al entrar: si hay invitaciones para mi correo, me uno a esos workspaces.
create or replace function public.accept_invites()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
  v_name text;
  v_count integer := 0;
  inv record;
begin
  if v_uid is null then
    return 0;
  end if;
  select u.email, coalesce(nullif(u.raw_user_meta_data ->> 'full_name', ''), split_part(u.email, '@', 1))
    into v_email, v_name
  from auth.users u where u.id = v_uid;

  for inv in
    select * from public.workspace_invites i where lower(i.email) = lower(v_email)
  loop
    insert into public.workspace_members
      (workspace_id, user_id, full_name, email, role, avatar_initials)
    values
      (inv.workspace_id, v_uid, v_name, v_email, inv.role, private.initials(v_name))
    on conflict (workspace_id, user_id) do nothing;
    delete from public.workspace_invites where id = inv.id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end $$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invites enable row level security;
alter table public.clients enable row level security;
alter table public.leads enable row level security;
alter table public.crm_templates enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.messages enable row level security;

-- Workspaces: los ve cualquier miembro; los edita un admin. Se crean con create_workspace().
create policy "workspaces_select" on public.workspaces
  for select to authenticated using (private.is_member(id));
create policy "workspaces_update" on public.workspaces
  for update to authenticated using (private.is_admin(id)) with check (private.is_admin(id));

-- Miembros: los ve el equipo; solo un admin los cambia o los quita.
-- Las altas llegan por create_workspace() y accept_invites().
create policy "workspace_members_select" on public.workspace_members
  for select to authenticated using (private.is_member(workspace_id));
create policy "workspace_members_update" on public.workspace_members
  for update to authenticated using (private.is_admin(workspace_id)) with check (private.is_admin(workspace_id));
create policy "workspace_members_delete" on public.workspace_members
  for delete to authenticated using (private.is_admin(workspace_id));

-- Invitaciones: solo admins.
create policy "workspace_invites_select" on public.workspace_invites
  for select to authenticated using (private.is_admin(workspace_id));
create policy "workspace_invites_insert" on public.workspace_invites
  for insert to authenticated with check (private.is_admin(workspace_id));
create policy "workspace_invites_delete" on public.workspace_invites
  for delete to authenticated using (private.is_admin(workspace_id));

-- Tablas operativas: acceso completo para los miembros del workspace.
do $$
declare tbl text;
begin
  foreach tbl in array array['clients', 'leads', 'crm_templates', 'projects', 'tasks']
  loop
    execute format('create policy "%1$s_select" on public.%1$s for select to authenticated using (private.is_member(workspace_id))', tbl);
    execute format('create policy "%1$s_insert" on public.%1$s for insert to authenticated with check (private.is_member(workspace_id))', tbl);
    execute format('create policy "%1$s_update" on public.%1$s for update to authenticated using (private.is_member(workspace_id)) with check (private.is_member(workspace_id))', tbl);
    execute format('create policy "%1$s_delete" on public.%1$s for delete to authenticated using (private.is_member(workspace_id))', tbl);
  end loop;
end $$;

-- Mensajes: los lee el equipo; cada uno escribe, edita y borra solo los suyos.
create policy "messages_select" on public.messages
  for select to authenticated using (private.is_member(workspace_id));
create policy "messages_insert" on public.messages
  for insert to authenticated
  with check (private.is_member(workspace_id) and private.is_own_member(sender_id));
create policy "messages_update" on public.messages
  for update to authenticated
  using (private.is_member(workspace_id) and private.is_own_member(sender_id))
  with check (private.is_member(workspace_id) and private.is_own_member(sender_id));
create policy "messages_delete" on public.messages
  for delete to authenticated
  using (private.is_member(workspace_id) and private.is_own_member(sender_id));

-- ============================================================================
-- PERMISOS (explícitos: nada para anon)
-- ============================================================================
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on
  public.workspaces, public.workspace_members, public.workspace_invites,
  public.clients, public.leads, public.crm_templates,
  public.projects, public.tasks, public.messages
  to authenticated;

grant usage on schema private to authenticated;
revoke all on all functions in schema private from public;
grant execute on function private.is_member(uuid), private.is_admin(uuid), private.is_own_member(uuid) to authenticated;

revoke all on function public.create_workspace(text, text), public.accept_invites() from public, anon;
grant execute on function public.create_workspace(text, text), public.accept_invites() to authenticated;

-- ============================================================================
-- REALTIME: cambios en vivo para todo el equipo
-- ============================================================================
do $$
declare tbl text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach tbl in array array['messages', 'tasks', 'leads', 'clients', 'projects', 'crm_templates']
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
