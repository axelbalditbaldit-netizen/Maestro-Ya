-- MaestroYa · Nota del trabajo: descripción corta y desglose de materiales (los llena el maestro)
alter table public.requests add column if not exists work_summary text;
alter table public.requests add column if not exists materials_detail jsonb not null default '[]';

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

-- Para terminar: 5 fotos + descripción + desglose (si hubo materiales)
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
