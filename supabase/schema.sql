-- ============================================================================
-- Error 404 · CRM & Operativa — Esquema Postgres para Supabase
-- Incluye: Workspaces, Miembros, Leads (Captación), Clientes, Proyectos,
-- Tareas, Catálogo de CRMs/Plantillas y Chats Contextuales (Realtime).
-- ============================================================================

create extension if not exists "pgcrypto";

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
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_entity on public.messages(workspace_id, entity_type, entity_id, channel, created_at);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.clients enable row level security;
alter table public.leads enable row level security;
alter table public.crm_templates enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.messages enable row level security;

-- Helper inline membership check: el usuario autenticado debe pertenecer al workspace
create policy "workspaces_select_member" on public.workspaces
  for select to authenticated
  using (
    exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = workspaces.id
        and wm.user_id = (select auth.uid())
    )
  );

create policy "workspace_members_select_same_workspace" on public.workspace_members
  for select to authenticated
  using (
    exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = workspace_members.workspace_id
        and wm.user_id = (select auth.uid())
    )
  );

-- Políticas homogéneas por pertenencia al workspace para tablas operativas
do $$
declare
  tbl text;
begin
  foreach tbl in array array['clients', 'leads', 'crm_templates', 'projects', 'tasks', 'messages']
  loop
    execute format(
      'create policy "%1$s_select" on public.%1$s for select to authenticated using (
        exists (
          select 1 from public.workspace_members wm
          where wm.workspace_id = %1$s.workspace_id
            and wm.user_id = (select auth.uid())
        )
      );', tbl
    );
    execute format(
      'create policy "%1$s_insert" on public.%1$s for insert to authenticated with check (
        exists (
          select 1 from public.workspace_members wm
          where wm.workspace_id = %1$s.workspace_id
            and wm.user_id = (select auth.uid())
        )
      );', tbl
    );
    execute format(
      'create policy "%1$s_update" on public.%1$s for update to authenticated using (
        exists (
          select 1 from public.workspace_members wm
          where wm.workspace_id = %1$s.workspace_id
            and wm.user_id = (select auth.uid())
        )
      ) with check (
        exists (
          select 1 from public.workspace_members wm
          where wm.workspace_id = %1$s.workspace_id
            and wm.user_id = (select auth.uid())
        )
      );', tbl
    );
    execute format(
      'create policy "%1$s_delete" on public.%1$s for delete to authenticated using (
        exists (
          select 1 from public.workspace_members wm
          where wm.workspace_id = %1$s.workspace_id
            and wm.user_id = (select auth.uid())
        )
      );', tbl
    );
  end loop;
end $$;

-- Habilitar Realtime para chats y tareas en vivo
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.tasks;
