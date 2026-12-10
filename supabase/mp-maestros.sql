-- MaestroYa · Cuentas de Mercado Pago de los maestros (pago dividido automático)
-- Los tokens SOLO los lee el servidor (service role). Ningún usuario puede verlos.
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

-- Marca pública (sin tokens) de que el maestro ya cobra directo
alter table public.pros add column if not exists mp_connected boolean not null default false;
-- Si el pago se dividió automáticamente
alter table public.requests add column if not exists split_paid boolean not null default false;

-- Un maestro no puede marcarse como conectado él mismo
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
