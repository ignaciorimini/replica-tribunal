-- Casos por cuenta. Los casos de demostración no tienen dueño y los ve cualquiera;
-- los que carga una persona sólo los ve ella.

alter table public.casos add column if not exists owner uuid references auth.users(id) on delete cascade;
alter table public.casos alter column owner set default auth.uid();
alter table public.casos alter column id set default gen_random_uuid()::text;
create index if not exists casos_owner_idx on public.casos (owner);

drop policy if exists "legajo publico" on public.casos;
create policy "veo demos y mis casos" on public.casos for select to anon, authenticated
  using (owner is null or owner = auth.uid());
create policy "cargo mis casos" on public.casos for insert to authenticated
  with check (owner = auth.uid());
create policy "borro mis casos" on public.casos for delete to authenticated
  using (owner = auth.uid());

-- El navegador lee todo menos resultado_real (sigue saliendo sólo por la vista).
grant select (id, titulo, legajo, owner, created_at) on public.casos to anon, authenticated;
grant insert (titulo, legajo, resultado_real) on public.casos to authenticated;
grant delete on public.casos to authenticated;

-- La vista del resultado real respeta el mismo criterio de dueño.
create or replace view public.resultados_reales with (security_invoker = false) as
  select id as caso_id, resultado_real from public.casos
  where owner is null or owner = auth.uid();
grant select on public.resultados_reales to anon, authenticated;

-- Estrategias: quien carga el caso escribe las dos estrategias, pero nadie las puede leer
-- desde el navegador. La lectura sigue siendo sólo para los roles de cada abogado.
grant insert on public.estrategias to authenticated;
create policy "escribo estrategias de mis casos" on public.estrategias for insert to authenticated
  with check (exists (select 1 from public.casos c where c.id = caso_id and c.owner = auth.uid()));

-- Las corridas de un caso borrado se van con él.
alter table public.corridas drop constraint if exists corridas_caso_id_fkey;
alter table public.corridas add constraint corridas_caso_id_fkey
  foreign key (caso_id) references public.casos(id) on delete cascade;
