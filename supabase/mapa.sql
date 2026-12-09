-- MaestroYa · Mapa y seguimiento en tiempo real
-- Ejecuta este archivo en Supabase > SQL Editor (después de schema.sql).

-- Ubicación del servicio (la pone el cliente al pedirlo)
alter table public.requests add column if not exists lat double precision;
alter table public.requests add column if not exists lng double precision;

-- Zona aproximada del maestro (redondeada a ~1 km, para mostrar "cerca de ti" sin revelar su casa)
alter table public.pros add column if not exists lat double precision;
alter table public.pros add column if not exists lng double precision;
alter table public.pros add column if not exists located_at timestamptz;

-- Posición en vivo del maestro durante un servicio (solo la ven el cliente de ese servicio y el maestro)
create table if not exists public.pro_live (
  request_id bigint primary key references public.requests(id) on delete cascade,
  pro_id uuid not null references public.pros(id) on delete cascade,
  lat double precision not null,
  lng double precision not null,
  heading double precision,
  updated_at timestamptz not null default now()
);
alter table public.pro_live enable row level security;

drop policy if exists "ver posición en vivo" on pro_live;
create policy "ver posición en vivo" on pro_live for select to authenticated using (
  pro_id = auth.uid() or is_admin() or exists (
    select 1 from requests r where r.id = request_id and r.client_id = auth.uid())
);
drop policy if exists "compartir mi posición" on pro_live;
create policy "compartir mi posición" on pro_live for insert to authenticated with check (
  pro_id = auth.uid() and exists (
    select 1 from requests r where r.id = request_id and r.pro_id = auth.uid()
      and r.status in ('asignada','en_camino','en_proceso'))
);
drop policy if exists "actualizar mi posición" on pro_live;
create policy "actualizar mi posición" on pro_live for update to authenticated
  using (pro_id = auth.uid())
  with check (pro_id = auth.uid() and exists (
    select 1 from requests r where r.id = request_id and r.pro_id = auth.uid()
      and r.status in ('asignada','en_camino','en_proceso')));

grant select, insert, update on public.pro_live to authenticated;
grant all on public.pro_live to service_role;

-- Activar tiempo real para pro_live
do $$ begin
  alter publication supabase_realtime add table public.pro_live;
exception when duplicate_object then null; when undefined_object then null; end $$;
