-- MaestroYa · Perfil completo del maestro
alter table public.pros add column if not exists years_exp int check (years_exp between 0 and 60);
alter table public.pros add column if not exists gallery text[] not null default '{}';
