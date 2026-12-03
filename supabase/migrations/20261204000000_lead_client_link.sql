-- Una oportunidad sabe de qué empresa es por su identificador, no por el nombre.
-- Se rellena al convertirla en cliente o al crearla desde la ficha de una empresa.
-- Si la empresa se borra, la oportunidad se queda, ya sin enlace.

alter table public.leads
  add column if not exists client_id uuid references public.clients(id) on delete set null;

create index if not exists idx_leads_client_id on public.leads(client_id);

-- Las oportunidades que ya había se enlazan con la empresa del mismo nombre de su división, si hay una sola.
update public.leads l
set client_id = c.id
from public.clients c
where l.client_id is null
  and c.workspace_id = l.workspace_id
  and c.division_id is not distinct from l.division_id
  and lower(btrim(c.company_name)) = lower(btrim(l.company_name))
  and (select count(*) from public.clients c2
       where c2.workspace_id = l.workspace_id
         and c2.division_id is not distinct from l.division_id
         and lower(btrim(c2.company_name)) = lower(btrim(l.company_name))) = 1;
