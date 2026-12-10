-- MaestroYa · Esquema de base de datos para Supabase
-- Ejecuta este archivo completo en Supabase > SQL Editor.

-- ========== Tablas ==========
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'cliente' check (role in ('cliente','maestro','admin')),
  full_name text not null default '',
  phone text,
  city text check (city in ('Tampico','Madero','Altamira')),
  created_at timestamptz not null default now()
);

create table if not exists public.pros (
  id uuid primary key references public.profiles(id) on delete cascade,
  specialties text[] not null default '{}',
  bio text default '',
  verified boolean not null default false,
  available boolean not null default true,
  rating numeric(3,2) not null default 0,
  jobs_count int not null default 0
);
alter table public.pros add column if not exists mp_connected boolean not null default false;

create table if not exists public.requests (
  id bigint generated always as identity primary key,
  client_id uuid not null references public.profiles(id) on delete cascade,
  specialty text not null check (specialty in ('Electricidad','Plomería','Carpintería','Tablaroca')),
  work_type text not null,
  description text not null,
  address text not null,
  city text not null check (city in ('Tampico','Madero','Altamira')),
  preferred_when text not null default 'Hoy',
  photos text[] not null default '{}',
  status text not null default 'abierta'
    check (status in ('abierta','asignada','en_camino','en_proceso','terminada','pagada','cancelada')),
  pro_id uuid references public.pros(id),
  accepted_quote_id bigint,
  created_at timestamptz not null default now()
);

create table if not exists public.quotes (
  id bigint generated always as identity primary key,
  request_id bigint not null references public.requests(id) on delete cascade,
  pro_id uuid not null references public.pros(id) on delete cascade,
  labor numeric(10,2) not null check (labor > 0),
  materials numeric(10,2) not null default 0 check (materials >= 0),
  message text default '',
  status text not null default 'enviada' check (status in ('enviada','aceptada','rechazada')),
  created_at timestamptz not null default now(),
  unique (request_id, pro_id)
);

do $$ begin
  alter table public.requests add constraint requests_accepted_quote_id_fkey
    foreign key (accepted_quote_id) references public.quotes(id) on delete set null;
exception when duplicate_object then null; end $$;

create table if not exists public.reviews (
  id bigint generated always as identity primary key,
  request_id bigint not null unique references public.requests(id) on delete cascade,
  client_id uuid not null references public.profiles(id),
  pro_id uuid not null references public.pros(id),
  stars int not null check (stars between 1 and 5),
  comment text default '',
  created_at timestamptz not null default now()
);

-- Pagos (paso 3)
alter table public.requests add column if not exists payment_id text;
alter table public.requests add column if not exists paid_amount numeric(10,2);
alter table public.requests add column if not exists paid_at timestamptz;
alter table public.requests add column if not exists payout_done boolean not null default false;
alter table public.requests add column if not exists work_photos text[] not null default '{}';
alter table public.requests add column if not exists work_summary text;
alter table public.requests add column if not exists materials_detail jsonb not null default '[]';

-- ========== Funciones auxiliares ==========
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- Crea el perfil al registrarse (datos de raw_user_meta_data)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r text := coalesce(new.raw_user_meta_data->>'role', 'cliente');
begin
  if r not in ('cliente','maestro') then r := 'cliente'; end if;
  insert into profiles (id, role, full_name, phone, city)
  values (new.id, r,
          coalesce(new.raw_user_meta_data->>'full_name', ''),
          new.raw_user_meta_data->>'phone',
          nullif(new.raw_user_meta_data->>'city', ''));
  if r = 'maestro' then
    insert into pros (id, specialties)
    values (new.id, coalesce(
      (select array_agg(x) from jsonb_array_elements_text(new.raw_user_meta_data->'specialties') x), '{}'));
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Un usuario no puede cambiar su propio rol
create or replace function public.protect_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() es nulo en el SQL Editor / service role: ahí sí se permite
  if auth.uid() is not null and not is_admin() then new.role := old.role; end if;
  return new;
end $$;
drop trigger if exists protect_profile on public.profiles;
create trigger protect_profile before update on public.profiles
  for each row execute function public.protect_profile();

-- Un maestro no puede auto-verificarse ni cambiar su calificación
create or replace function public.protect_pro() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not is_admin()
     and coalesce(current_setting('maestroya.internal', true), '') <> 'on' then
    new.verified := old.verified;
    new.rating := old.rating;
    new.jobs_count := old.jobs_count;
    new.mp_connected := old.mp_connected;
  end if;
  return new;
end $$;
drop trigger if exists protect_pro on public.pros;
create trigger protect_pro before update on public.pros
  for each row execute function public.protect_pro();

-- ========== Acciones (cambios de estado controlados) ==========
-- El cliente acepta una cotización
create or replace function public.accept_quote(p_quote_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare q quotes; r requests;
begin
  select * into q from quotes where id = p_quote_id;
  if not found then raise exception 'Cotización no encontrada'; end if;
  select * into r from requests where id = q.request_id for update;
  if r.client_id <> auth.uid() then raise exception 'No autorizado'; end if;
  if r.status <> 'abierta' then raise exception 'La solicitud ya fue asignada'; end if;
  update quotes set status = case when id = q.id then 'aceptada' else 'rechazada' end
    where request_id = r.id;
  update requests set status = 'asignada', pro_id = q.pro_id, accepted_quote_id = q.id where id = r.id;
end $$;

-- Cambios de estado del servicio
create or replace function public.set_request_status(p_request_id bigint, p_status text) returns void
language plpgsql security definer set search_path = public as $$
declare r requests; mat numeric;
begin
  select * into r from requests where id = p_request_id for update;
  if not found then raise exception 'Solicitud no encontrada'; end if;
  if is_admin() then
    update requests set status = p_status where id = r.id; return;
  end if;
  -- Maestro asignado avanza el trabajo
  if r.pro_id = auth.uid() and (
       (r.status = 'asignada' and p_status = 'en_camino') or
       (r.status = 'en_camino' and p_status = 'en_proceso') or
       (r.status = 'en_proceso' and p_status = 'terminada')) then
    if p_status = 'terminada' then
      if coalesce(array_length(r.work_photos, 1), 0) < 5 then
        raise exception 'Sube al menos 5 fotos del trabajo terminado.';
      end if;
      select materials into mat from quotes where id = r.accepted_quote_id;
      if coalesce(length(trim(r.work_summary)), 0) < 10 or (coalesce(mat, 0) > 0 and jsonb_array_length(r.materials_detail) = 0) then
        raise exception 'Llena la nota del trabajo: descripción y materiales usados.';
      end if;
    end if;
    update requests set status = p_status where id = r.id; return;
  end if;
  -- Cliente cancela (antes de que llegue) o confirma y paga
  -- (El paso a 'pagada' lo hace el servidor al confirmar el pago de Mercado Pago.)
  if r.client_id = auth.uid() and
       r.status in ('abierta','asignada') and p_status = 'cancelada' then
    update requests set status = p_status where id = r.id; return;
  end if;
  raise exception 'Cambio de estado no permitido';
end $$;

-- Recalcula calificación del maestro al recibir reseña
create or replace function public.on_review() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('maestroya.internal', 'on', true);
  update pros set
    rating = (select round(avg(stars)::numeric, 2) from reviews where pro_id = new.pro_id),
    jobs_count = (select count(*) from reviews where pro_id = new.pro_id)
  where id = new.pro_id;
  perform set_config('maestroya.internal', 'off', true);
  return new;
end $$;
drop trigger if exists on_review on public.reviews;
create trigger on_review after insert on public.reviews
  for each row execute function public.on_review();

-- ========== Seguridad por filas (RLS) ==========
alter table public.profiles enable row level security;
alter table public.pros enable row level security;
alter table public.requests enable row level security;
alter table public.quotes enable row level security;
alter table public.reviews enable row level security;

drop policy if exists "perfiles visibles" on profiles;
create policy "perfiles visibles" on profiles for select to authenticated using (
  id = auth.uid() or is_admin()
  or exists (select 1 from pros p where p.id = profiles.id)              -- los maestros son públicos
  or exists (select 1 from requests r where r.client_id = profiles.id and r.pro_id = auth.uid()) -- cliente de mi trabajo
);
drop policy if exists "editar mi perfil" on profiles;
create policy "editar mi perfil" on profiles for update to authenticated
  using (id = auth.uid() or is_admin()) with check (id = auth.uid() or is_admin());

drop policy if exists "maestros visibles" on pros;
create policy "maestros visibles" on pros for select using (true);
drop policy if exists "editar mi ficha" on pros;
create policy "editar mi ficha" on pros for update to authenticated
  using (id = auth.uid() or is_admin()) with check (id = auth.uid() or is_admin());

drop policy if exists "crear solicitud" on requests;
create policy "crear solicitud" on requests for insert to authenticated
  with check (client_id = auth.uid() and status = 'abierta' and pro_id is null);
drop policy if exists "ver solicitudes" on requests;
create policy "ver solicitudes" on requests for select to authenticated using (
  client_id = auth.uid() or pro_id = auth.uid() or is_admin() or (
    status = 'abierta' and exists (
      select 1 from pros p
      where p.id = auth.uid() and p.verified and requests.specialty = any(p.specialties)
    )
  )
);

drop policy if exists "admin edita solicitudes" on requests;
create policy "admin edita solicitudes" on requests for update to authenticated
  using (is_admin()) with check (is_admin());

drop policy if exists "enviar cotización" on quotes;
create policy "enviar cotización" on quotes for insert to authenticated with check (
  pro_id = auth.uid() and status = 'enviada' and exists (
    select 1 from requests r join pros p on p.id = auth.uid()
    where r.id = request_id and r.status = 'abierta' and p.verified and r.specialty = any(p.specialties)
  )
);
drop policy if exists "ver cotizaciones" on quotes;
create policy "ver cotizaciones" on quotes for select to authenticated using (
  pro_id = auth.uid() or is_admin() or exists (
    select 1 from requests r where r.id = request_id and r.client_id = auth.uid())
);

drop policy if exists "ver reseñas" on reviews;
create policy "ver reseñas" on reviews for select using (true);
drop policy if exists "dejar reseña" on reviews;
create policy "dejar reseña" on reviews for insert to authenticated with check (
  client_id = auth.uid() and exists (
    select 1 from requests r where r.id = request_id and r.client_id = auth.uid()
      and r.status = 'pagada' and r.pro_id = reviews.pro_id)
);

-- ========== Fotos (Storage) ==========
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', true)
  on conflict (id) do nothing;
drop policy if exists "subir mis fotos" on storage.objects;
create policy "subir mis fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "ver fotos" on storage.objects;
create policy "ver fotos" on storage.objects for select using (bucket_id = 'fotos');

-- ========== Permisos para la API ==========
-- (Los proyectos nuevos de Supabase no dan estos permisos automáticamente.
--  Las reglas RLS de arriba siguen decidiendo qué fila puede ver o cambiar cada usuario.)
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant select on public.pros, public.reviews to anon;
grant usage, select on all sequences in schema public to authenticated, service_role;
grant execute on all functions in schema public to authenticated, service_role;

-- Foto de perfil
alter table public.profiles add column if not exists avatar_url text;

-- Perfil completo del maestro
alter table public.pros add column if not exists years_exp int check (years_exp between 0 and 60);
alter table public.pros add column if not exists gallery text[] not null default '{}';

-- El maestro asignado guarda las fotos de su trabajo (solo fotos subidas por él)
create or replace function public.save_work_photos(p_request_id bigint, p_urls text[]) returns void
language plpgsql security definer set search_path = public as $$
declare r requests; u text;
begin
  select * into r from requests where id = p_request_id for update;
  if not found or r.pro_id is distinct from auth.uid() then raise exception 'No permitido'; end if;
  if r.status not in ('asignada','en_camino','en_proceso') then raise exception 'El trabajo ya no admite cambios de fotos'; end if;
  if coalesce(array_length(p_urls, 1), 0) > 12 then raise exception 'Máximo 12 fotos'; end if;
  foreach u in array coalesce(p_urls, '{}') loop
    if position('/storage/v1/object/public/fotos/' || auth.uid()::text || '/' in u) = 0 then
      raise exception 'Foto no válida';
    end if;
  end loop;
  update requests set work_photos = coalesce(p_urls, '{}') where id = r.id;
end $$;
grant execute on function public.save_work_photos(bigint, text[]) to authenticated;


-- Cuentas de Mercado Pago de los maestros (pago dividido automático)
create table if not exists public.pro_mp (
  pro_id uuid primary key references public.pros(id) on delete cascade,
  mp_user_id text not null,
  access_token text not null,
  refresh_token text,
  expires_at timestamptz,
  connected_at timestamptz not null default now()
);
alter table public.pro_mp enable row level security;
revoke all on public.pro_mp from anon, authenticated;
grant select, insert, update, delete on public.pro_mp to service_role;
alter table public.pros add column if not exists mp_connected boolean not null default false;
alter table public.requests add column if not exists split_paid boolean not null default false;

-- El maestro guarda la descripción y el desglose. La suma de materiales debe coincidir con lo cotizado.
create or replace function public.save_work_report(p_request_id bigint, p_summary text, p_items jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare r requests; q quotes; it jsonb; suma numeric := 0; limpio jsonb := '[]';
begin
  select * into r from requests where id = p_request_id for update;
  if not found or r.pro_id is distinct from auth.uid() then raise exception 'No permitido'; end if;
  if r.status not in ('asignada','en_camino','en_proceso') then raise exception 'La nota ya no se puede cambiar'; end if;
  select * into q from quotes where id = r.accepted_quote_id;
  if length(trim(coalesce(p_summary, ''))) < 10 then raise exception 'Describe el trabajo (mínimo 10 letras).'; end if;
  if jsonb_typeof(coalesce(p_items, '[]')) <> 'array' or jsonb_array_length(coalesce(p_items, '[]')) > 30 then raise exception 'Desglose no válido'; end if;
  for it in select * from jsonb_array_elements(coalesce(p_items, '[]')) loop
    if length(trim(coalesce(it->>'nombre', ''))) = 0 or (it->>'cantidad')::numeric <= 0 or (it->>'precio')::numeric < 0 then
      raise exception 'Revisa los materiales: cada uno necesita nombre, cantidad y precio.';
    end if;
    suma := suma + round((it->>'cantidad')::numeric * (it->>'precio')::numeric, 2);
    limpio := limpio || jsonb_build_array(jsonb_build_object(
      'nombre', left(trim(it->>'nombre'), 80), 'cantidad', (it->>'cantidad')::numeric, 'precio', (it->>'precio')::numeric));
  end loop;
  if abs(suma - coalesce(q.materials, 0)) > 0.01 then
    raise exception 'Los materiales suman $% y cotizaste $%. Deben coincidir.', suma, coalesce(q.materials, 0);
  end if;
  update requests set work_summary = left(trim(p_summary), 400), materials_detail = limpio where id = r.id;
end $$;
grant execute on function public.save_work_report(bigint, text, jsonb) to authenticated;

