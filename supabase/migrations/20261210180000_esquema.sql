-- Réplica: esquema base con reglas de acceso (RLS).
-- Todo el contenido del caso es ficticio.

-- ─────────────────────────────────────────────────────────────
-- Casos: el legajo público (jsonb). Lo puede leer cualquiera.
-- ─────────────────────────────────────────────────────────────
create table public.casos (
  id text primary key,
  titulo text not null,
  legajo jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.casos enable row level security;
create policy "legajo publico" on public.casos for select to anon, authenticated using (true);

-- ─────────────────────────────────────────────────────────────
-- Estrategias privadas de cada abogado.
-- Ni anon ni authenticated tienen política: el navegador no ve nada.
-- Cada abogado es un rol de Postgres que sólo ve su propia fila.
-- ─────────────────────────────────────────────────────────────
create table public.estrategias (
  caso_id text not null references public.casos(id) on delete cascade,
  lado text not null check (lado in ('actora', 'art')),
  estrategia text not null,
  primary key (caso_id, lado)
);
alter table public.estrategias enable row level security;
alter table public.estrategias force row level security;
revoke all on public.estrategias from anon, authenticated;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'abogado_actora') then
    create role abogado_actora nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'abogado_art') then
    create role abogado_art nologin;
  end if;
end $$;

-- El rol postgres (que usa la Edge Function) puede "ponerse el saco" de cada abogado con SET ROLE.
grant abogado_actora to postgres with set true;
grant abogado_art to postgres with set true;

grant usage on schema public to abogado_actora, abogado_art;
grant select on public.estrategias to abogado_actora, abogado_art;

create policy "la actora sólo lee su estrategia" on public.estrategias
  for select to abogado_actora using (lado = 'actora');
create policy "la ART sólo lee su estrategia" on public.estrategias
  for select to abogado_art using (lado = 'art');

-- ─────────────────────────────────────────────────────────────
-- Corridas: una por juicio simulado. Dueño = sesión anónima.
-- ─────────────────────────────────────────────────────────────
create table public.corridas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lote_id uuid,
  caso_id text not null references public.casos(id),
  indice int not null default 0,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'en_curso', 'terminada', 'error')),
  variante jsonb not null default '{}'::jsonb,
  tachadas int not null default 0,
  resultado jsonb,
  error text,
  created_at timestamptz not null default now()
);
create index on public.corridas (lote_id);
create index on public.corridas (user_id);
alter table public.corridas enable row level security;
create policy "veo mis corridas" on public.corridas for select to authenticated using (user_id = auth.uid());

-- ─────────────────────────────────────────────────────────────
-- Mensajes de la sala: alegatos, réplicas, votos, árbitro, veredicto.
-- ─────────────────────────────────────────────────────────────
create table public.mensajes (
  id bigint generated always as identity primary key,
  corrida_id uuid not null references public.corridas(id) on delete cascade,
  etapa text not null check (etapa in ('alegato', 'replica', 'arbitro', 'voto', 'veredicto')),
  emisor text not null,     -- actora | art | arbitro | juez_1 | juez_2 | juez_3
  destinatario text not null,
  texto text not null,
  datos jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index on public.mensajes (corrida_id, id);
alter table public.mensajes enable row level security;
create policy "veo mensajes de mis corridas" on public.mensajes for select to authenticated
  using (exists (select 1 from public.corridas c where c.id = corrida_id and c.user_id = auth.uid()));

-- ─────────────────────────────────────────────────────────────
-- Citas tachadas por el árbitro (código determinístico).
-- ─────────────────────────────────────────────────────────────
create table public.tachadas (
  id bigint generated always as identity primary key,
  corrida_id uuid not null references public.corridas(id) on delete cascade,
  mensaje_id bigint references public.mensajes(id) on delete cascade,
  emisor text not null,
  cita text not null,
  motivo text not null,
  created_at timestamptz not null default now()
);
create index on public.tachadas (corrida_id);
alter table public.tachadas enable row level security;
create policy "veo tachadas de mis corridas" on public.tachadas for select to authenticated
  using (exists (select 1 from public.corridas c where c.id = corrida_id and c.user_id = auth.uid()));

-- Sólo lectura desde el navegador; escribe la Edge Function.
grant select on public.casos to anon, authenticated;
grant select on public.corridas, public.mensajes, public.tachadas to authenticated;
revoke insert, update, delete on public.corridas, public.mensajes, public.tachadas, public.casos from anon, authenticated;

-- Realtime
alter publication supabase_realtime add table public.corridas, public.mensajes, public.tachadas;
