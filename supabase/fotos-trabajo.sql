-- MaestroYa · Fotos del trabajo terminado (mínimo 5 antes de cobrar)
alter table public.requests add column if not exists work_photos text[] not null default '{}';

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

-- Para marcar "terminada" el maestro necesita al menos 5 fotos
create or replace function public.set_request_status(p_request_id bigint, p_status text) returns void
language plpgsql security definer set search_path = public as $$
declare r requests;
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
    if p_status = 'terminada' and coalesce(array_length(r.work_photos, 1), 0) < 5 then
      raise exception 'Sube al menos 5 fotos del trabajo terminado.';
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
