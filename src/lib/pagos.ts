import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { totales } from "@/lib/constants";

const MP = "https://api.mercadopago.com";

export const pagosReales = () => Boolean((process.env.MERCADOPAGO_ACCESS_TOKEN ?? "").replace(/[^\x21-\x7E]/g, ""));

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** Crea una preferencia de Checkout Pro y devuelve la URL de pago. */
export async function crearPreferencia(opts: { requestId: number; titulo: string; total: number; email?: string }) {
  const res = await fetch(`${MP}/checkout/preferences`, {
    method: "POST",
    headers: { Authorization: `Bearer ${(process.env.MERCADOPAGO_ACCESS_TOKEN ?? "").replace(/[^\x21-\x7E]/g, "")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [{ id: String(opts.requestId), title: `MaestroYa · ${opts.titulo}`, quantity: 1, unit_price: Number(opts.total.toFixed(2)), currency_id: "MXN" }],
      payer: opts.email ? { email: opts.email } : undefined,
      external_reference: String(opts.requestId),
      back_urls: {
        success: `${siteUrl()}/mis-servicios/${opts.requestId}?pago=ok`,
        pending: `${siteUrl()}/mis-servicios/${opts.requestId}?pago=pendiente`,
        failure: `${siteUrl()}/mis-servicios/${opts.requestId}?pago=error`,
      },
      auto_return: "approved",
      notification_url: `${siteUrl()}/api/mercadopago`,
    }),
  });
  if (!res.ok) throw new Error(`Mercado Pago respondió ${res.status}`);
  const data = (await res.json()) as { init_point: string };
  return data.init_point;
}

/** Consulta un pago en Mercado Pago y, si está aprobado y el monto cuadra, marca el servicio como pagado. */
export async function procesarPago(paymentId: string) {
  const res = await fetch(`${MP}/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${(process.env.MERCADOPAGO_ACCESS_TOKEN ?? "").replace(/[^\x21-\x7E]/g, "")}` },
    cache: "no-store",
  });
  if (!res.ok) return false;
  const pago = (await res.json()) as { status: string; external_reference: string; transaction_amount: number };
  if (pago.status !== "approved") return false;
  return marcarPagado(Number(pago.external_reference), String(paymentId), pago.transaction_amount);
}

/** Marca como pagado un servicio terminado, comprobando que el monto sea el total de la cotización aceptada. */
export async function marcarPagado(requestId: number, paymentId: string, monto: number) {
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
  }).eq("id", requestId).eq("status", "terminada");
  return !error;
}
