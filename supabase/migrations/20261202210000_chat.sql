-- Chat de equipo por proyecto (HUG-20): responder, reaccionar, editar, borrar, fijar,
-- avisos automáticos, mensajes convertidos en tarea y equipo asignado al proyecto.

alter table public.messages
  add column if not exists kind text not null default 'user' check (kind in ('user', 'system')),
  add column if not exists reply_to_id uuid references public.messages(id) on delete set null,
  add column if not exists reactions jsonb not null default '{}'::jsonb,
  add column if not exists edited_at timestamptz,
  add column if not exists deleted boolean not null default false,
  add column if not exists pinned boolean not null default false,
  add column if not exists task_id uuid references public.tasks(id) on delete set null;

create index if not exists idx_messages_reply_to_id on public.messages(reply_to_id);
create index if not exists idx_messages_task_id on public.messages(task_id);

-- Equipo asignado al proyecto, además de quien lo lleva.
alter table public.projects
  add column if not exists member_ids uuid[] not null default '{}';

-- Reaccionar, fijar y enlazar una tarea lo hace cualquiera del equipo, también en
-- mensajes ajenos. El texto y todo lo demás siguen siendo solo de quien lo escribió:
-- la política deja pasar el cambio y este disparador devuelve a su valor lo que no toca.
drop policy if exists "messages_update" on public.messages;
create policy "messages_update" on public.messages
  for update to authenticated
  using (private.is_member(workspace_id))
  with check (private.is_member(workspace_id));

create or replace function private.guard_message_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    return new;
  end if;
  -- nadie cambia de quién es un mensaje ni cuándo se escribió
  new.workspace_id := old.workspace_id;
  new.sender_id := old.sender_id;
  new.created_at := old.created_at;
  if private.is_own_member(old.sender_id) then
    return new;
  end if;
  -- quien no lo escribió solo puede cambiar reactions, pinned y task_id
  new.entity_type := old.entity_type;
  new.entity_id := old.entity_id;
  new.channel := old.channel;
  new.sender_name := old.sender_name;
  new.sender_role := old.sender_role;
  new.is_client_author := old.is_client_author;
  new.content := old.content;
  new.kind := old.kind;
  new.reply_to_id := old.reply_to_id;
  new.edited_at := old.edited_at;
  new.deleted := old.deleted;
  return new;
end $$;

drop trigger if exists trg_guard_message_update on public.messages;
create trigger trg_guard_message_update
  before update on public.messages
  for each row execute function private.guard_message_update();
