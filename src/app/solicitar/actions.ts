"use server";

import { redirect } from "next/navigation";
import { SUPABASE_URL } from "@/lib/env";
import { requirePerfil } from "@/lib/auth";
import { CENTROS, CIUDADES, CUANDO, ESPECIALIDADES } from "@/lib/constants";

const q = (s: string) => encodeURIComponent(s);

export async function crearSolicitud(formData: FormData) {
  const { supabase, user } = await requirePerfil();
  const esp = ESPECIALIDADES.find((e) => e.slug === formData.get("esp"));
  const work_type = String(formData.get("work_type") ?? "");
  const description = String(formData.get("description") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const city = String(formData.get("city") ?? "");
  const preferred_when = String(formData.get("preferred_when") ?? "Hoy");
  const volver = `/solicitar?esp=${esp?.slug ?? ""}&error=`;

  if (!esp || !(esp.tipos as readonly string[]).includes(work_type)) redirect(volver + q("Elige el tipo de trabajo."));
  if (description.length < 10) redirect(volver + q("Describe el problema con un poco más de detalle."));
  if (!address) redirect(volver + q("Escribe la dirección del servicio."));
  if (!CIUDADES.includes(city as (typeof CIUDADES)[number])) redirect(volver + q("Elige la ciudad."));
  if (!(CUANDO as readonly string[]).includes(preferred_when)) redirect(volver + q("Elige cuándo lo necesitas."));

  const base = `${SUPABASE_URL}/storage/v1/object/public/fotos/${user.id}/`;
  const photos = formData.getAll("photos").map(String).filter((u) => u.startsWith(base)).slice(0, 4);

  const latN = Number(formData.get("lat")), lngN = Number(formData.get("lng"));
  const dentro = Number.isFinite(latN) && Number.isFinite(lngN) && latN > 21.8 && latN < 22.8 && lngN > -98.4 && lngN < -97.5;
  const lat = dentro ? latN : CENTROS[city].lat, lng = dentro ? lngN : CENTROS[city].lng;

  const { data, error } = await supabase.from("requests").insert({
    client_id: user.id, specialty: esp.name, work_type, description, address, city, preferred_when, photos, lat, lng,
  }).select("id").single();
  if (error) redirect(volver + q("No pudimos guardar la solicitud: " + error.message));
  redirect(`/mis-servicios/${data.id}?ok=${q("¡Listo! Los maestros cercanos ya pueden enviarte cotizaciones.")}`);
}
