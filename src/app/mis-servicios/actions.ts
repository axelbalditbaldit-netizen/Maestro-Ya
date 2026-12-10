"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requirePerfil } from "@/lib/auth";
import { COMISION, totales } from "@/lib/constants";

const q = (s: string) => encodeURIComponent(s);

export async function aceptarCotizacion(formData: FormData) {
  const { supabase } = await requirePerfil();
  const quoteId = Number(formData.get("quote_id"));
  const reqId = Number(formData.get("request_id"));
  const { error } = await supabase.rpc("accept_quote", { p_quote_id: quoteId });
  if (error) redirect(`/mis-servicios/${reqId}?error=${q(error.message)}`);
  revalidatePath(`/mis-servicios/${reqId}`);
  redirect(`/mis-servicios/${reqId}?ok=${q("Contrataste al maestro. Te avisaremos cuando vaya en camino.")}`);
}

export async function cambiarEstado(formData: FormData) {
  const { supabase, perfil } = await requirePerfil();
  const reqId = Number(formData.get("request_id"));
  const status = String(formData.get("status"));
  const destino = perfil.role === "maestro" ? `/maestro/trabajo/${reqId}` : `/mis-servicios/${reqId}`;
  const { error } = await supabase.rpc("set_request_status", { p_request_id: reqId, p_status: status });
  if (error) redirect(`${destino}?error=${q(error.message)}`);
  revalidatePath(destino);
  redirect(destino);
}

export async function calificar(formData: FormData) {
  const { supabase, user } = await requirePerfil();
  const reqId = Number(formData.get("request_id"));
  const stars = Number(formData.get("stars"));
  const comment = String(formData.get("comment") ?? "").trim();
  const { data: r } = await supabase.from("requests").select("pro_id").eq("id", reqId).single();
  if (!r?.pro_id || !(stars >= 1 && stars <= 5)) redirect(`/mis-servicios/${reqId}?error=${q("Elige una calificación de 1 a 5 estrellas.")}`);
  const { error } = await supabase.from("reviews").insert({ request_id: reqId, client_id: user.id, pro_id: r.pro_id, stars, comment });
  if (error) redirect(`/mis-servicios/${reqId}?error=${q("No pudimos guardar tu calificación.")}`);
  redirect(`/mis-servicios/${reqId}?ok=${q("¡Gracias por calificar!")}`);
}

export async function pagar(formData: FormData) {
  const { supabase, user } = await requirePerfil();
  const reqId = Number(formData.get("request_id"));
  const { data: r } = await supabase.from("requests")
    .select("id, client_id, pro_id, status, work_type, quotes!requests_accepted_quote_id_fkey(labor, materials)").eq("id", reqId).single();
  if (!r || r.client_id !== user.id || r.status !== "terminada") redirect(`/mis-servicios/${reqId}?error=${q("Este servicio no está listo para pagarse.")}`);
  const cot = r.quotes as unknown as { labor: number; materials: number } | null;
  const { total } = totales(Number(cot?.labor ?? 0), Number(cot?.materials ?? 0));
  const { pagosReales, crearPreferencia, marcarPagado, tokenMaestro } = await import("@/lib/pagos");
  if (pagosReales()) {
    let url: string;
    try {
      const tokenVendedor = await tokenMaestro(r.pro_id);
      url = await crearPreferencia({ requestId: reqId, titulo: r.work_type, total, email: user.email, tokenVendedor, comision: Number(cot?.labor ?? 0) * COMISION });
    } catch {
      redirect(`/mis-servicios/${reqId}?error=${q("No pudimos conectar con Mercado Pago. Intenta de nuevo.")}`);
    }
    redirect(url);
  }
  // Modo prueba: sin Mercado Pago configurado, el pago se simula.
  const ok = await marcarPagado(reqId, `prueba-${Date.now()}`, total);
  if (!ok) redirect(`/mis-servicios/${reqId}?error=${q("No se pudo registrar el pago.")}`);
  revalidatePath(`/mis-servicios/${reqId}`);
  redirect(`/mis-servicios/${reqId}?ok=${q("Pago registrado (modo prueba). ¡Gracias!")}`);
}
