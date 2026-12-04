-- Deshacer una llamada apuntada por error (HUG-24). El historial sigue sin borrarse: la llamada
-- queda marcada como deshecha, con quién y cuándo, y guarda cómo estaba la empresa antes para
-- poder devolverla a ese punto.

alter table public.prospect_events
  add column if not exists before jsonb,
  add column if not exists undone_at timestamptz,
  add column if not exists undone_by uuid references public.workspace_members(id) on delete set null,
  add column if not exists undone_by_name text not null default '';

create index if not exists idx_prospect_events_undone_by on public.prospect_events(undone_by);

-- Cualquiera del equipo puede deshacer (quien llama puede equivocarse y lo corrige otro),
-- pero solo puede tocar estas tres columnas y firmando con su nombre.
drop policy if exists "prospect_events_undo" on public.prospect_events;
create policy "prospect_events_undo" on public.prospect_events
  for update to authenticated
  using (private.is_member(workspace_id))
  with check (private.is_member(workspace_id) and private.is_own_member(undone_by));

revoke update on public.prospect_events from authenticated;
grant update (undone_at, undone_by, undone_by_name) on public.prospect_events to authenticated;

-- Una llamada deshecha no cuenta en la medición.
create or replace function public.prospect_stats(p_from timestamptz)
returns table (member_id uuid, member_name text, outcome text, total bigint)
language sql stable security invoker set search_path = '' as $$
  select e.member_id, max(e.member_name), e.outcome, count(*)
  from public.prospect_events e
  where e.kind = 'call' and e.created_at >= p_from and e.undone_at is null
  group by e.member_id, e.outcome
$$;

revoke all on function public.prospect_stats(timestamptz) from public, anon;
grant execute on function public.prospect_stats(timestamptz) to authenticated;
