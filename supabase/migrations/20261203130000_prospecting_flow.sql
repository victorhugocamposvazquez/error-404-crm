-- ============================================================================
-- Prospección: trabajar los prospectos captados (HUG-21)
-- Reparto, cola de llamadas, historial, segmentos guardados e importación.
-- Parte de las tablas de 20261201220500_prospection.sql.
-- ============================================================================

-- 1. CAMPOS DE TRABAJO Y CAMPOS PARA FILTRAR ---------------------------------
-- `status` sigue siendo el de la captura (raw, enriched, qualified…) hasta que la
-- llamada lo cierra: promoted (interesado), discarded (no interesa o teléfono
-- erróneo) o do_not_contact. Lo demás se deduce: sin intentos = sin llamar;
-- con intentos y sin cerrar = en seguimiento.
alter table public.prospects
  add column if not exists assigned_to uuid references public.workspace_members(id) on delete set null,
  add column if not exists next_action_at timestamptz,
  add column if not exists attempts integer not null default 0,
  add column if not exists last_outcome text not null default ''
    check (last_outcome in ('', 'no_answer', 'callback', 'interested', 'not_interested', 'wrong_number', 'do_not_contact')),
  add column if not exists last_contact_at timestamptz,
  add column if not exists discard_reason text not null default '',
  -- Sacados de tech_signals, del teléfono y del código postal para filtrar sin abrir el JSON:
  add column if not exists software text not null default '',
  add column if not exists franchise text not null default '',
  add column if not exists has_mobile boolean not null default false;

create or replace function private.derive_prospect_fields()
returns trigger language plpgsql set search_path = '' as $$
declare
  provinces constant text[] := array[
    'Álava', 'Albacete', 'Alicante', 'Almería', 'Ávila', 'Badajoz', 'Baleares', 'Barcelona', 'Burgos', 'Cáceres',
    'Cádiz', 'Castellón', 'Ciudad Real', 'Córdoba', 'A Coruña', 'Cuenca', 'Girona', 'Granada', 'Guadalajara', 'Gipuzkoa',
    'Huelva', 'Huesca', 'Jaén', 'León', 'Lleida', 'La Rioja', 'Lugo', 'Madrid', 'Málaga', 'Murcia',
    'Navarra', 'Ourense', 'Asturias', 'Palencia', 'Las Palmas', 'Pontevedra', 'Salamanca', 'Santa Cruz de Tenerife', 'Cantabria', 'Segovia',
    'Sevilla', 'Soria', 'Tarragona', 'Teruel', 'Toledo', 'Valencia', 'Valladolid', 'Bizkaia', 'Zamora', 'Zaragoza',
    'Ceuta', 'Melilla'
  ];
  prefix integer;
begin
  -- La provincia sale del código postal: el origen trae región, país o nada.
  if new.postal_code ~ '^[0-9]{5}$' then
    prefix := substr(new.postal_code, 1, 2)::integer;
    if prefix between 1 and 52 then
      new.province := provinces[prefix];
    end if;
  end if;
  new.software := coalesce(
    (select string_agg(value, ', ')
       from jsonb_array_elements_text(
         case when jsonb_typeof(new.tech_signals -> 'realEstateSoftware') = 'array'
              then new.tech_signals -> 'realEstateSoftware' else '[]'::jsonb end)),
    '');
  new.franchise := case
    when new.tech_signals ->> 'isFranchise' = 'true'
      then coalesce(nullif(new.tech_signals ->> 'franchiseName', ''), 'Franquicia')
    else '' end;
  new.has_mobile := right(regexp_replace(new.phone, '[^0-9]', '', 'g'), 9) ~ '^[67]' or new.whatsapp <> '';
  return new;
end $$;

drop trigger if exists trg_derive_prospect_fields on public.prospects;
create trigger trg_derive_prospect_fields
  before insert or update of postal_code, tech_signals, phone, whatsapp on public.prospects
  for each row execute function private.derive_prospect_fields();

-- Lo que ya estuviera cargado pasa por el disparador.
update public.prospects set postal_code = postal_code;

create index if not exists idx_prospects_queue
  on public.prospects(workspace_id, assigned_to, next_action_at)
  where status not in ('promoted', 'discarded', 'do_not_contact');
create index if not exists idx_prospects_workspace_province
  on public.prospects(workspace_id, province);
create index if not exists idx_prospects_assigned_to
  on public.prospects(assigned_to) where assigned_to is not null;

-- 2. HISTORIAL: cada llamada, nota o reparto. Solo se añade; no se edita.
create table if not exists public.prospect_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  prospect_id uuid not null references public.prospects(id) on delete cascade,
  member_id uuid references public.workspace_members(id) on delete set null,
  member_name text not null default '',
  kind text not null check (kind in ('call', 'note', 'assign')),
  outcome text not null default ''
    check (outcome in ('', 'no_answer', 'callback', 'interested', 'not_interested', 'wrong_number', 'do_not_contact')),
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_prospect_events_prospect
  on public.prospect_events(prospect_id, created_at desc);
create index if not exists idx_prospect_events_workspace_created
  on public.prospect_events(workspace_id, created_at desc);
create index if not exists idx_prospect_events_member_id
  on public.prospect_events(member_id);

alter table public.prospect_events enable row level security;
create policy "prospect_events_select" on public.prospect_events
  for select to authenticated using (private.is_member(workspace_id));
-- Cada uno firma lo suyo: nadie apunta una llamada a nombre de otro.
create policy "prospect_events_insert" on public.prospect_events
  for insert to authenticated
  with check (private.is_member(workspace_id) and private.is_own_member(member_id));

revoke all on public.prospect_events from anon;
grant select, insert on public.prospect_events to authenticated;

-- 3. SEGMENTOS GUARDADOS: un nombre y los filtros que lo definen.
create table if not exists public.prospect_segments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  filters jsonb not null default '{}'::jsonb,
  created_by uuid references public.workspace_members(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_prospect_segments_workspace
  on public.prospect_segments(workspace_id);
create index if not exists idx_prospect_segments_created_by
  on public.prospect_segments(created_by);

alter table public.prospect_segments enable row level security;
create policy "prospect_segments_select" on public.prospect_segments
  for select to authenticated using (private.is_member(workspace_id));
create policy "prospect_segments_insert" on public.prospect_segments
  for insert to authenticated with check (private.is_member(workspace_id));
create policy "prospect_segments_update" on public.prospect_segments
  for update to authenticated using (private.is_member(workspace_id)) with check (private.is_member(workspace_id));
create policy "prospect_segments_delete" on public.prospect_segments
  for delete to authenticated using (private.is_member(workspace_id));

revoke all on public.prospect_segments from anon;
grant select, insert, update, delete on public.prospect_segments to authenticated;

-- 4. IMPORTAR EL FICHERO DE CAPTURA, POR TANDAS ------------------------------
-- Inserta las empresas nuevas y actualiza las que ya estaban (misma dedupe_key),
-- sin tocar el trabajo hecho: a quién está asignada, intentos, siguiente llamada
-- y, si ya se cerró (interesada, descartada, no contactar), tampoco el estado.
-- Corre con los permisos de quien llama: solo importa en su propio espacio.
create or replace function public.import_prospects(p_vertical uuid, p_rows jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  ws uuid;
  n_new integer;
  n_all integer;
begin
  select workspace_id into ws from public.prospect_verticals where id = p_vertical;
  if ws is null then
    raise exception 'No existe esa vertical o no es de tu espacio' using errcode = '42501';
  end if;

  with incoming as (
    select distinct on (r.dedupe_key) r.*
    from jsonb_to_recordset(p_rows) as r(
      dedupe_key text, osm_id text, company_name text, legal_name text, cif text,
      address text, city text, province text, postal_code text, country text,
      lat double precision, lng double precision,
      website text, email text, email_mx_valid boolean, additional_emails jsonb,
      phone text, whatsapp text, additional_phones jsonb,
      instagram_url text, linkedin_url text, facebook_url text, other_socials jsonb,
      tech_signals jsonb, contacts jsonb, sources jsonb,
      score integer, score_breakdown jsonb, status text)
    where coalesce(r.dedupe_key, '') <> '' and coalesce(r.company_name, '') <> ''
  ), up as (
    insert into public.prospects as p (
      workspace_id, vertical_id, dedupe_key, osm_id, company_name, legal_name, cif,
      address, city, province, postal_code, country, lat, lng,
      website, email, email_mx_valid, additional_emails, phone, whatsapp, additional_phones,
      instagram_url, linkedin_url, facebook_url, other_socials,
      tech_signals, contacts, sources, score, score_breakdown, status)
    select
      ws, p_vertical, i.dedupe_key, i.osm_id, i.company_name, coalesce(i.legal_name, ''), coalesce(i.cif, ''),
      coalesce(i.address, ''), coalesce(i.city, ''), coalesce(i.province, ''), coalesce(i.postal_code, ''),
      coalesce(nullif(i.country, ''), 'ES'), i.lat, i.lng,
      coalesce(i.website, ''), coalesce(i.email, ''), i.email_mx_valid,
      array(select jsonb_array_elements_text(case when jsonb_typeof(i.additional_emails) = 'array' then i.additional_emails else '[]'::jsonb end)),
      coalesce(i.phone, ''), coalesce(i.whatsapp, ''),
      array(select jsonb_array_elements_text(case when jsonb_typeof(i.additional_phones) = 'array' then i.additional_phones else '[]'::jsonb end)),
      coalesce(i.instagram_url, ''), coalesce(i.linkedin_url, ''), coalesce(i.facebook_url, ''),
      coalesce(i.other_socials, '{}'::jsonb), coalesce(i.tech_signals, '{}'::jsonb),
      coalesce(i.contacts, '[]'::jsonb), coalesce(i.sources, '[]'::jsonb),
      least(100, greatest(0, coalesce(i.score, 0))), coalesce(i.score_breakdown, '{}'::jsonb),
      case when i.status in ('raw', 'enriching', 'enriched', 'qualified') then i.status else 'raw' end
    from incoming i
    on conflict (workspace_id, vertical_id, dedupe_key) do update set
      osm_id = excluded.osm_id,
      company_name = excluded.company_name,
      legal_name = excluded.legal_name,
      cif = excluded.cif,
      address = excluded.address,
      city = excluded.city,
      province = excluded.province,
      postal_code = excluded.postal_code,
      country = excluded.country,
      lat = excluded.lat,
      lng = excluded.lng,
      website = excluded.website,
      email = excluded.email,
      email_mx_valid = excluded.email_mx_valid,
      additional_emails = excluded.additional_emails,
      phone = excluded.phone,
      whatsapp = excluded.whatsapp,
      additional_phones = excluded.additional_phones,
      instagram_url = excluded.instagram_url,
      linkedin_url = excluded.linkedin_url,
      facebook_url = excluded.facebook_url,
      other_socials = excluded.other_socials,
      tech_signals = excluded.tech_signals,
      contacts = excluded.contacts,
      sources = excluded.sources,
      score = excluded.score,
      score_breakdown = excluded.score_breakdown,
      status = case when p.status in ('promoted', 'discarded', 'do_not_contact') then p.status else excluded.status end
    returning (xmax = 0) as inserted
  )
  select count(*) filter (where inserted), count(*) into n_new, n_all from up;

  return jsonb_build_object('nuevas', n_new, 'actualizadas', n_all - n_new);
end $$;

revoke all on function public.import_prospects(uuid, jsonb) from public, anon;
grant execute on function public.import_prospects(uuid, jsonb) to authenticated;

-- 5. MEDICIÓN: llamadas por persona y resultado desde una fecha.
create or replace function public.prospect_stats(p_from timestamptz)
returns table (member_id uuid, member_name text, outcome text, total bigint)
language sql stable security invoker set search_path = '' as $$
  select e.member_id, max(e.member_name), e.outcome, count(*)
  from public.prospect_events e
  where e.kind = 'call' and e.created_at >= p_from
  group by e.member_id, e.outcome
$$;

revoke all on function public.prospect_stats(timestamptz) from public, anon;
grant execute on function public.prospect_stats(timestamptz) to authenticated;
