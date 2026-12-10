import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { totales } from "@/lib/constants";

const MP = "https://api.mercadopago.com";

const limpio = (v?: string) => (v ?? "").replace(/[^\x21-\x7E]/g, "");
const tokenPlataforma = () => limpio(process.env.MERCADOPAGO_ACCESS_TOKEN);

/** Hay app de Marketplace configurada (los maestros pueden conectar su cuenta). */
export const splitDisponible = () => Boolean(limpio(process.env.MERCADOPAGO_CLIENT_ID) && limpio(process.env.MERCADOPAGO_CLIENT_SECRET));

export function urlConexion(state: string) {
  const p = new URLSearchParams({
    client_id: limpio(process.env.MERCADOPAGO_CLIENT_ID), response_type: "code", platform_id: "mp",
    state, redirect_uri: `${siteUrl()}/api/mercadopago/oauth`,
  });
  return `https://auth.mercadopago.com.mx/authorization?${p}`;
}

type Tok = { access_token: string; refresh_token?: string; expires_in?: number; user_id: number | string };

async function pedirToken(extra: Record<string, string>) {
  const res = await fetch(`${MP}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: limpio(process.env.MERCADOPAGO_CLIENT_ID), client_secret: limpio(process.env.MERCADOPAGO_CLIENT_SECRET), ...extra }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Mercado Pago OAuth respondió ${res.status}`);
  return (await res.json()) as Tok;
}

async function guardarToken(proId: string, t: Tok) {
  const db = createAdminClient();
  await db.from("pro_mp").upsert({
    pro_id: proId, mp_user_id: String(t.user_id), access_token: t.access_token, refresh_token: t.refresh_token ?? null,
    expires_at: t.expires_in ? new Date(Date.now() + t.expires_in * 1000).toISOString() : null, connected_at: new Date().toISOString(),
  });
  await db.from("pros").update({ mp_connected: true }).eq("id", proId);
}

/** Cambia el código de autorización por el token del maestro y lo guarda. */
export async function conectarMaestro(proId: string, code: string) {
  const t = await pedirToken({ grant_type: "authorization_code", code, redirect_uri: `${siteUrl()}/api/mercadopago/oauth` });
  await guardarToken(proId, t);
}

export async function desconectarMaestro(proId: string) {
  const db = createAdminClient();
  await db.from("pro_mp").delete().eq("pro_id", proId);
  await db.from("pros").update({ mp_connected: false }).eq("id", proId);
}

/** Token vigente del maestro (lo renueva si vence en menos de 15 días). null si no está conectado. */
export async function tokenMaestro(proId: string | null | undefined) {
  if (!proId || !splitDisponible()) return null;
  const db = createAdminClient();
  const { data } = await db.from("pro_mp").select("access_token, refresh_token, expires_at").eq("pro_id", proId).maybeSingle();
  if (!data) return null;
  const vence = data.expires_at ? new Date(data.expires_at).getTime() : Infinity;
  if (vence - Date.now() > 15 * 86400000) return data.access_token as string;
  if (!data.refresh_token) return vence > Date.now() ? (data.access_token as string) : null;
  try {
    const t = await pedirToken({ grant_type: "refresh_token", refresh_token: data.refresh_token });
    await guardarToken(proId, t);
    return t.access_token;
  } catch {
    return vence > Date.now() ? (data.access_token as string) : null;
  }
}

export const pagosReales = () => Boolean((process.env.MERCADOPAGO_ACCESS_TOKEN ?? "").replace(/[^\x21-\x7E]/g, ""));

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** Crea una preferencia de Checkout Pro y devuelve la URL de pago. */
export async function crearPreferencia(opts: { requestId: number; titulo: string; total: number; email?: string; tokenVendedor?: string | null; comision?: number }) {
  const res = await fetch(`${MP}/checkout/preferences`, {
    method: "POST",
    headers: { Authorization: `Bearer ${opts.tokenVendedor || tokenPlataforma()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      // Pago dividido: el dinero cae en la cuenta del maestro y MaestroYa recibe su comisión
      ...(opts.tokenVendedor && opts.comision ? { marketplace_fee: Number(opts.comision.toFixed(2)) } : {}),
      items: [{ id: String(opts.requestId), title: `MaestroYa · ${opts.titulo}`, quantity: 1, unit_price: Number(opts.total.toFixed(2)), currency_id: "MXN" }],
      payer: opts.email ? { email: opts.email } : undefined,
      external_reference: String(opts.requestId),
      back_urls: {
        success: `${siteUrl()}/mis-servicios/${opts.requestId}?pago=ok`,
        pending: `${siteUrl()}/mis-servicios/${opts.requestId}?pago=pendiente`,
        failure: `${siteUrl()}/mis-servicios/${opts.requestId}?pago=error`,
      },
      auto_return: "approved",
      notification_url: `${siteUrl()}/api/mercadopago?req=${opts.requestId}`,
    }),
  });
  if (!res.ok) throw new Error(`Mercado Pago respondió ${res.status}`);
  const data = (await res.json()) as { init_point: string };
  return data.init_point;
}

/** Consulta un pago en Mercado Pago y, si está aprobado y el monto cuadra, marca el servicio como pagado. */
export async function procesarPago(paymentId: string, requestId?: number) {
  // Si el servicio es de un maestro conectado, el pago vive en su cuenta: se consulta con su token
  let tokenVend: string | null = null;
  if (requestId) {
    const { data: r } = await createAdminClient().from("requests").select("pro_id").eq("id", requestId).maybeSingle();
    tokenVend = await tokenMaestro(r?.pro_id);
  }
  for (const tok of [tokenVend, tokenPlataforma()].filter(Boolean) as string[]) {
    const res = await fetch(`${MP}/v1/payments/${encodeURIComponent(paymentId)}`, { headers: { Authorization: `Bearer ${tok}` }, cache: "no-store" });
    if (!res.ok) continue;
    const pago = (await res.json()) as { status: string; external_reference: string; transaction_amount: number };
    if (pago.status !== "approved") return false;
    if (requestId && Number(pago.external_reference) !== requestId) return false;
    return marcarPagado(Number(pago.external_reference), String(paymentId), pago.transaction_amount, tok === tokenVend);
  }
  return false;
}

/** Marca como pagado un servicio terminado, comprobando que el monto sea el total de la cotización aceptada. */
export async function marcarPagado(requestId: number, paymentId: string, monto: number, dividido = false) {
  const db = createAdminClient();
  const { data: r } = await db.from("requests")
    .select("id, status, quotes!requests_accepted_quote_id_fkey(labor, materials)").eq("id", requestId).single();
  if (!r) return false;
  if (r.status === "pagada") return true;
  const q = r.quotes as unknown as { labor: number; materials: number } | null;
  const { total } = totales(Number(q?.labor ?? 0), Number(q?.materials ?? 0));
  if (r.status !== "terminada" || Math.abs(total - monto) > 0.01) return false;
  const { error } = await db.from("requests").update({
    status: "pagada", payment_id: paymentId, paid_amount: monto, paid_at: new Date().toISOString(),
    ...(dividido ? { split_paid: true, payout_done: true } : {}),
  }).eq("id", requestId).eq("status", "terminada");
  return !error;
}
