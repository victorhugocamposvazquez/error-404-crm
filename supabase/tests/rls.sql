\set ON_ERROR_STOP on
\set A '00000000-0000-0000-0000-00000000000a'
\set B '00000000-0000-0000-0000-00000000000b'
\set C '00000000-0000-0000-0000-00000000000c'
insert into auth.users values (:'A','a@x.es','{"full_name":"Ana Admin"}'), (:'B','b@x.es','{"full_name":"Berto Comercial"}'), (:'C','c@x.es','{}');

create schema if not exists t;
create or replace function t.expect(label text, got bigint, want bigint) returns void language plpgsql as $$
begin
  if got is distinct from want then raise exception 'FALLO %: esperado %, obtenido %', label, want, got; end if;
  raise notice 'ok  %', label;
end $$;
create or replace function t.must_fail(label text, stmt text) returns void language plpgsql as $$
begin
  begin execute stmt; exception when others then raise notice 'ok  % (rechazado: %)', label, sqlerrm; return; end;
  raise exception 'FALLO %: debía rechazarse', label;
end $$;
grant usage on schema t to authenticated, anon;

-- ── A crea su workspace ────────────────────────────────────────────────
set role authenticated; set request.jwt.claim.sub = :'A';
select public.create_workspace('Error 404 Studio', 'Ana Admin') as ws \gset
select t.expect('A ve su workspace', (select count(*) from workspaces), 1);
select t.expect('A ve miembros (sin recursión RLS)', (select count(*) from workspace_members), 1);
select id as ma from workspace_members where user_id = :'A' \gset
insert into clients (id, workspace_id, company_name, contact_name, email, owner_id) values ('11111111-1111-1111-1111-111111111111', :'ws', 'Acme', 'Pepe', 'p@acme.es', :'ma');
insert into leads (workspace_id, title, company_name, contact_name, email, service_type, owner_id) values (:'ws', 'CRM a medida', 'Beta', 'Lola', 'l@beta.es', 'crm_medida', :'ma');
insert into projects (id, workspace_id, client_id, name, service_type, owner_id) values ('22222222-2222-2222-2222-222222222222', :'ws', '11111111-1111-1111-1111-111111111111', 'CRM Acme', 'crm_medida', :'ma');
insert into tasks (workspace_id, project_id, title, assignee_id) values (:'ws', '22222222-2222-2222-2222-222222222222', 'Kick-off', :'ma');
insert into messages (workspace_id, entity_type, entity_id, channel, sender_id, sender_name, content) values (:'ws', 'project', '22222222-2222-2222-2222-222222222222', 'interno', :'ma', 'Ana', 'Hola');
insert into workspace_invites (workspace_id, email, role) values (:'ws', 'B@x.es', 'comercial');
insert into divisions (id, workspace_id, name) values ('33333333-3333-3333-3333-333333333333', :'ws', 'Inmobiliaria');
insert into training_docs (workspace_id, division_id, title) values (:'ws', '33333333-3333-3333-3333-333333333333', 'Guion');
update leads set division_id = '33333333-3333-3333-3333-333333333333';
update clients set notes = 'x' where id = '11111111-1111-1111-1111-111111111111';
select t.expect('updated_at se actualiza', (select count(*) from clients where updated_at >= created_at and notes = 'x'), 1);

-- ── C: ajeno ───────────────────────────────────────────────────────────
set request.jwt.claim.sub = :'C';
select t.expect('C no ve workspaces', (select count(*) from workspaces), 0);
select t.expect('C no ve leads', (select count(*) from leads), 0);
select t.expect('C no ve divisiones ni formación', (select count(*) from divisions) + (select count(*) from training_docs), 0);
select t.expect('C no ve mensajes', (select count(*) from messages), 0);
select t.expect('C no ve miembros', (select count(*) from workspace_members), 0);
select t.must_fail('C no puede insertar lead ajeno', format($q$insert into leads (workspace_id, title, company_name, contact_name, email, service_type) values (%L, 't','c','n','e','crm_medida')$q$, :'ws'));
select t.must_fail('C no puede colarse como miembro', format($q$insert into workspace_members (workspace_id, user_id, full_name, email, role) values (%L, %L, 'C', 'c@x.es', 'admin')$q$, :'ws', :'C'));
select t.expect('C: accept_invites sin invitación', (select public.accept_invites())::bigint, 0);

-- ── B: invitado ────────────────────────────────────────────────────────
set request.jwt.claim.sub = :'B';
select t.expect('B aún no ve nada', (select count(*) from leads), 0);
select t.expect('B acepta invitación', (select public.accept_invites())::bigint, 1);
select t.expect('B ya ve leads', (select count(*) from leads), 1);
select t.expect('B ve la división y su formación', (select count(*) from divisions) + (select count(*) from training_docs), 2);
select t.expect('B ve 2 miembros', (select count(*) from workspace_members), 2);
select id as mb from workspace_members where user_id = :'B' \gset
insert into messages (workspace_id, entity_type, entity_id, channel, sender_id, sender_name, content) values (:'ws', 'project', '22222222-2222-2222-2222-222222222222', 'interno', :'mb', 'Berto', 'Buenas');
select t.must_fail('B no puede suplantar a A en un mensaje', format($q$insert into messages (workspace_id, entity_type, entity_id, channel, sender_id, sender_name, content) values (%L, 'project', '22222222-2222-2222-2222-222222222222', 'interno', %L, 'Ana', 'falso')$q$, :'ws', :'ma'));
update workspace_members set role = 'admin' where id = :'mb';
select t.expect('B no puede hacerse admin', (select count(*) from workspace_members where id = :'mb' and role = 'admin'), 0);
select t.must_fail('B no puede invitar', format($q$insert into workspace_invites (workspace_id, email) values (%L, 'z@x.es')$q$, :'ws'));
update messages set content = 'editado' where sender_id = :'ma';
select t.expect('B no edita mensajes de A', (select count(*) from messages where content = 'editado'), 0);
-- Chat de equipo: en un mensaje ajeno se puede reaccionar, fijar y enlazar una tarea; nada más.
update messages set reactions = jsonb_build_object('👍', jsonb_build_array(:'mb')), pinned = true where sender_id = :'ma';
select t.expect('B reacciona y fija un mensaje de A', (select count(*) from messages where sender_id = :'ma' and pinned and reactions ? '👍'), 1);
update messages set deleted = true, content = '', sender_name = 'Berto', sender_id = :'mb', kind = 'system' where sender_id = :'ma';
select t.expect('B no borra ni se apropia de un mensaje de A', (select count(*) from messages where sender_id = :'ma' and not deleted and content = 'Hola' and sender_name = 'Ana' and kind = 'user'), 1);
update messages set content = 'Buenas tardes', edited_at = now(), sender_id = :'ma' where sender_id = :'mb';
select t.expect('B edita lo suyo, pero no lo firma como A', (select count(*) from messages where sender_id = :'mb' and content = 'Buenas tardes' and edited_at is not null), 1);
select id as msg_a from messages where sender_id = :'ma' \gset
select t.must_fail('B no puede reescribir un mensaje de A con un upsert', format($q$insert into messages (id, workspace_id, entity_type, entity_id, channel, sender_id, sender_name, content) values (%L, %L, 'project', '22222222-2222-2222-2222-222222222222', 'interno', %L, 'Ana', 'falso') on conflict (id) do update set content = excluded.content$q$, :'msg_a', :'ws', :'ma'));
update leads set stage = 'contactado';
select t.expect('B sí mueve leads', (select count(*) from leads where stage = 'contactado'), 1);

-- ── Prospección: importar, filtrar, trabajar y medir ───────────────────
insert into prospect_verticals (id, workspace_id, slug, name) values ('44444444-4444-4444-4444-444444444444', :'ws', 'inmobiliarias', 'Inmobiliarias');
select t.expect('importar: entran dos y se saltan la repetida y la que no tiene clave', ((select public.import_prospects('44444444-4444-4444-4444-444444444444', $j$[
  {"dedupe_key":"domain:uno.es","company_name":"Uno","postal_code":"15001","phone":"+34 981 000 000","whatsapp":"","score":80,"status":"qualified","tech_signals":{"realEstateSoftware":["Inmovilla"],"isFranchise":true,"franchiseName":"Tecnocasa"}},
  {"dedupe_key":"domain:dos.es","company_name":"Dos","postal_code":"28010","phone":"+34 612 345 678","score":140,"status":"rara","additional_emails":["a@dos.es"]},
  {"dedupe_key":"domain:dos.es","company_name":"Dos","postal_code":"28010","phone":"+34 612 345 678","score":140,"status":"rara"},
  {"dedupe_key":"","company_name":"Sin clave"}
]$j$::jsonb)) ->> 'nuevas')::bigint, 2);
select t.expect('la provincia sale del código postal', (select count(*) from prospects where (dedupe_key = 'domain:uno.es' and province = 'A Coruña') or (dedupe_key = 'domain:dos.es' and province = 'Madrid')), 2);
select t.expect('programa, franquicia y móvil quedan listos para filtrar', (select count(*) from prospects where (dedupe_key = 'domain:uno.es' and software = 'Inmovilla' and franchise = 'Tecnocasa' and not has_mobile) or (dedupe_key = 'domain:dos.es' and software = '' and franchise = '' and has_mobile and score = 100 and status = 'raw')), 2);
update prospects set assigned_to = :'mb', attempts = 1, status = 'discarded', last_outcome = 'not_interested' where dedupe_key = 'domain:uno.es';
select t.expect('reimportar actualiza la que ya estaba', ((select public.import_prospects('44444444-4444-4444-4444-444444444444', $j$[{"dedupe_key":"domain:uno.es","company_name":"Uno Renovada","postal_code":"15001","phone":"+34 981 000 000","score":90,"status":"qualified"}]$j$::jsonb)) ->> 'actualizadas')::bigint, 1);
select t.expect('y no deshace el trabajo: estado cerrado, asignación e intentos', (select count(*) from prospects where dedupe_key = 'domain:uno.es' and company_name = 'Uno Renovada' and score = 90 and status = 'discarded' and assigned_to = :'mb' and attempts = 1), 1);
select id as p1 from prospects where dedupe_key = 'domain:uno.es' \gset
insert into prospect_events (workspace_id, prospect_id, member_id, member_name, kind, outcome) values (:'ws', :'p1', :'mb', 'Berto', 'call', 'not_interested');
select t.must_fail('B no apunta una llamada a nombre de A', format($q$insert into prospect_events (workspace_id, prospect_id, member_id, member_name, kind, outcome) values (%L, %L, %L, 'Ana', 'call', 'interested')$q$, :'ws', :'p1', :'ma'));
select t.must_fail('el historial no se edita', $q$update prospect_events set note = 'cambiado'$q$);
select t.expect('medición: una llamada de B', (select coalesce(sum(total), 0) from public.prospect_stats(now() - interval '1 day') where member_id = :'mb')::bigint, 1);
select t.must_fail('B no deshace una llamada a nombre de A', format($q$update prospect_events set undone_at = now(), undone_by = %L where prospect_id = %L$q$, :'ma', :'p1'));
update prospect_events set undone_at = now(), undone_by = :'mb', undone_by_name = 'Berto' where prospect_id = :'p1';
select t.expect('B deshace una llamada firmando con su nombre', (select count(*) from prospect_events where prospect_id = :'p1' and undone_by = :'mb' and undone_at is not null), 1);
select t.must_fail('deshacer no deja cambiar lo que se apuntó', format($q$update prospect_events set outcome = 'interested', undone_by = %L where prospect_id = %L$q$, :'mb', :'p1'));
select t.expect('una llamada deshecha no cuenta en la medición', (select coalesce(sum(total), 0) from public.prospect_stats(now() - interval '1 day') where member_id = :'mb')::bigint, 0);
insert into prospect_segments (workspace_id, name, filters, created_by) values (:'ws', 'A Coruña sin programa', '{"province":"A Coruña"}', :'mb');
set request.jwt.claim.sub = :'C';
select t.expect('C no ve prospectos, historial ni segmentos', (select count(*) from prospects) + (select count(*) from prospect_events) + (select count(*) from prospect_segments), 0);
select t.must_fail('C no importa en un espacio ajeno', $q$select public.import_prospects('44444444-4444-4444-4444-444444444444', '[{"dedupe_key":"x","company_name":"X"}]'::jsonb)$q$);
set request.jwt.claim.sub = :'B';

-- ── Actividad de una oportunidad: llamadas, correos, reuniones y notas ─
select id as lead1 from leads where company_name = 'Beta' \gset
insert into lead_activities (workspace_id, lead_id, member_id, member_name, kind, outcome, summary) values (:'ws', :'lead1', :'mb', 'Berto', 'llamada', 'contesto', 'Quieren demo el jueves');
select t.expect('la actividad queda guardada y la ve el equipo', (select count(*) from lead_activities where lead_id = :'lead1' and summary = 'Quieren demo el jueves')::bigint, 1);
select t.must_fail('B no apunta actividad a nombre de A', format($q$insert into lead_activities (workspace_id, lead_id, member_id, member_name, kind, summary) values (%L, %L, %L, 'Ana', 'nota', 'x')$q$, :'ws', :'lead1', :'ma'));
select t.must_fail('solo los tipos de actividad conocidos', format($q$insert into lead_activities (workspace_id, lead_id, member_id, kind, summary) values (%L, %L, %L, 'paloma', 'x')$q$, :'ws', :'lead1', :'mb'));
select t.must_fail('la actividad no se edita', $q$update lead_activities set summary = 'otra cosa'$q$);
select t.must_fail('ni se borra suelta', $q$delete from lead_activities$q$);
set request.jwt.claim.sub = :'C';
select t.expect('C no ve la actividad de otro espacio', (select count(*) from lead_activities)::bigint, 0);
select t.must_fail('C no apunta actividad en una oportunidad ajena', format($q$insert into lead_activities (workspace_id, lead_id, kind, summary) values (%L, %L, 'nota', 'x')$q$, :'ws', :'lead1'));
set request.jwt.claim.sub = :'B';

-- ── Una oportunidad enlazada con su empresa ────────────────────────────
insert into clients (id, workspace_id, company_name, contact_name, email) values ('55555555-5555-5555-5555-555555555555', :'ws', 'Beta', 'Lola', 'l@beta.es');
update leads set client_id = '55555555-5555-5555-5555-555555555555' where id = :'lead1';
select t.expect('la oportunidad queda enlazada con su empresa', (select count(*) from leads where id = :'lead1' and client_id = '55555555-5555-5555-5555-555555555555')::bigint, 1);
select t.must_fail('no se enlaza con una empresa que no existe', format($q$update leads set client_id = '66666666-6666-6666-6666-666666666666' where id = %L$q$, :'lead1'));
delete from clients where id = '55555555-5555-5555-5555-555555555555';
select t.expect('al borrar la empresa, la oportunidad se queda sin enlace', (select count(*) from leads where id = :'lead1' and client_id is null)::bigint, 1);

-- ── anon ───────────────────────────────────────────────────────────────
reset request.jwt.claim.sub; set role anon;
select t.must_fail('anon sin acceso a leads', 'select count(*) from leads');
select t.must_fail('anon no puede crear workspace', $q$select public.create_workspace('x','y')$q$);
reset role;
select 'TODAS LAS PRUEBAS RLS OK' as resultado;
