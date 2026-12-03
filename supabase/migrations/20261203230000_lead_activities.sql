-- ============================================================================
-- Actividad de una oportunidad: llamadas, correos, reuniones y notas.
-- Antes se guardaba en el navegador de quien la apuntaba; ahora la ve todo el equipo.
-- Es un historial: se añade, no se edita ni se borra (desaparece con su oportunidad).
-- ============================================================================

create table if not exists public.lead_activities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  member_id uuid references public.workspace_members(id) on delete set null,
  member_name text not null default '',
  kind text not null check (kind in ('llamada', 'email', 'reunion', 'nota')),
  outcome text not null default '' check (outcome in ('', 'contesto', 'no_contesto', 'reunion', 'descartado')),
  summary text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_lead_activities_lead
  on public.lead_activities(lead_id, created_at desc);
create index if not exists idx_lead_activities_workspace_created
  on public.lead_activities(workspace_id, created_at desc);
create index if not exists idx_lead_activities_member_id
  on public.lead_activities(member_id);

alter table public.lead_activities enable row level security;

drop policy if exists "lead_activities_select" on public.lead_activities;
create policy "lead_activities_select" on public.lead_activities
  for select to authenticated using (private.is_member(workspace_id));

-- Cada uno firma lo suyo: nadie apunta una llamada a nombre de otro.
drop policy if exists "lead_activities_insert" on public.lead_activities;
create policy "lead_activities_insert" on public.lead_activities
  for insert to authenticated
  with check (private.is_member(workspace_id) and private.is_own_member(member_id));

revoke all on public.lead_activities from anon;
revoke all on public.lead_activities from authenticated;
grant select, insert on public.lead_activities to authenticated;
