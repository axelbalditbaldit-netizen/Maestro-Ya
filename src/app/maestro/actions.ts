"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requirePerfil } from "@/lib/auth";
import { ESPECIALIDADES } from "@/lib/constants";

const q = (s: string) => encodeURIComponent(s);

export async function enviarCotizacion(formData: FormData) {
  const { supabase, user } = await requirePerfil("maestro");
  const request_id = Number(formData.get("request_id"));
  const labor = Number(formData.get("labor"));
  const materials = Number(formData.get("materials") || 0);
  const message = String(formData.get("message") ?? "").trim().slice(0, 300);
  if (!(labor > 0) || materials < 0) redirect(`/maestro?error=${q("Escribe un precio válido de mano de obra.")}`);
  const { error } = await supabase.from("quotes").insert({ request_id, pro_id: user.id, labor, materials, message });
  if (error) redirect(`/maestro?error=${q(error.code === "23505" ? "Ya enviaste una cotización para esa solicitud." : "No se pudo enviar la cotización.")}`);
  revalidatePath("/maestro");
  redirect(`/maestro?ok=${q("Cotización enviada. Te avisaremos si el cliente te contrata.")}`);
}

export async function cambiarDisponibilidad(formData: FormData) {
  const { supabase, user } = await requirePerfil("maestro");
  await supabase.from("pros").update({ available: formData.get("available") === "true" }).eq("id", user.id);
  revalidatePath("/maestro");
  redirect("/maestro");
}

export async function guardarFicha(formData: FormData) {
  const { supabase, user } = await requirePerfil("maestro");
  const specialties = formData.getAll("specialties").map(String).filter((s) => ESPECIALIDADES.some((e) => e.name === s));
  const bio = String(formData.get("bio") ?? "").trim().slice(0, 500);
  const anos = String(formData.get("years_exp") ?? "").trim();
  const years_exp = anos === "" ? null : Math.min(60, Math.max(0, Math.round(Number(anos)) || 0));
  if (!specialties.length) redirect(`/cuenta?error=${q("Elige al menos una especialidad.")}`);
  let { error } = await supabase.from("pros").update({ specialties, bio, years_exp }).eq("id", user.id);
  // Si aún no se corre perfil-maestro.sql, guarda sin los años de experiencia
  if (error) ({ error } = await supabase.from("pros").update({ specialties, bio }).eq("id", user.id));
  if (error) redirect(`/cuenta?error=${q("No se pudo guardar.")}`);
  redirect(`/cuenta?ok=${q("Datos guardados.")}`);
}

/** Guarda la zona aproximada del maestro (redondeada a ~1 km). */
export async function guardarZona(lat: number, lng: number) {
  const { supabase, user } = await requirePerfil("maestro");
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
  await supabase.from("pros").update({ lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100, located_at: new Date().toISOString() }).eq("id", user.id);
}

/** Guarda la galería de trabajos del maestro (hasta 8 fotos propias). */
export async function guardarGaleria(urls: string[]) {
  const { supabase, user } = await requirePerfil("maestro");
  const { SUPABASE_URL } = await import("@/lib/env");
  const pref = `${SUPABASE_URL}/storage/v1/object/public/fotos/${user.id}/`;
  const gallery = (Array.isArray(urls) ? urls : []).map(String).filter((u) => u.startsWith(pref)).slice(0, 8);
  const { error } = await supabase.from("pros").update({ gallery }).eq("id", user.id);
  revalidatePath(`/maestros/${user.id}`);
  return { ok: !error };
}

/** Guarda las fotos del trabajo realizado (el maestro asignado; mínimo 5 para terminar). */
export async function guardarFotosTrabajo(requestId: number, urls: string[]) {
  const { supabase } = await requirePerfil("maestro");
  const lista = (Array.isArray(urls) ? urls : []).map(String).slice(0, 12);
  const { error } = await supabase.rpc("save_work_photos", { p_request_id: Number(requestId), p_urls: lista });
  revalidatePath(`/maestro/trabajo/${requestId}`);
  return { ok: !error, error: error?.message };
}

/** El maestro desconecta su cuenta de Mercado Pago (vuelve al pago manual por el admin). */
export async function desconectarMP() {
  const { user } = await requirePerfil("maestro");
  const { desconectarMaestro } = await import("@/lib/pagos");
  await desconectarMaestro(user.id);
  revalidatePath("/maestro");
  redirect(`/maestro?ok=${q("Cuenta de Mercado Pago desconectada.")}`);
}

export type Material = { nombre: string; cantidad: number; precio: number };

/** Guarda la nota del trabajo: descripción corta y desglose de materiales. */
export async function guardarNota(requestId: number, resumen: string, items: Material[]) {
  const { supabase } = await requirePerfil("maestro");
  const limpios = (Array.isArray(items) ? items : []).slice(0, 30).map((m) => ({
    nombre: String(m?.nombre ?? "").trim().slice(0, 80),
    cantidad: Number(m?.cantidad),
    precio: Number(m?.precio),
  }));
  if (limpios.some((m) => !m.nombre || !Number.isFinite(m.cantidad) || m.cantidad <= 0 || !Number.isFinite(m.precio) || m.precio < 0)) {
    return { ok: false, error: "Revisa los materiales: cada uno necesita nombre, cantidad y precio." };
  }
  const { error } = await supabase.rpc("save_work_report", { p_request_id: Number(requestId), p_summary: String(resumen ?? ""), p_items: limpios });
  revalidatePath(`/maestro/trabajo/${requestId}`);
  if (error) return { ok: false, error: error.message.includes("save_work_report") ? "Falta activar esta función en Supabase (nota-trabajo.sql)." : error.message };
  return { ok: true };
}
