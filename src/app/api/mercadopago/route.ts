import { NextResponse, type NextRequest } from "next/server";
import { pagosReales, procesarPago } from "@/lib/pagos";

// Webhook de Mercado Pago. Solo confiamos en lo que devuelve la API al consultar el pago.
export async function POST(req: NextRequest) {
  if (!pagosReales()) return NextResponse.json({ ok: false }, { status: 404 });
  const url = req.nextUrl;
  let id = url.searchParams.get("data.id") ?? url.searchParams.get("id");
  let tipo = url.searchParams.get("type") ?? url.searchParams.get("topic");
  try {
    const body = await req.json();
    id = body?.data?.id ?? id;
    tipo = body?.type ?? tipo;
  } catch {}
  const req_ = Number(url.searchParams.get("req"));
  if (tipo === "payment" && id) await procesarPago(String(id), Number.isInteger(req_) && req_ > 0 ? req_ : undefined);
  return NextResponse.json({ ok: true });
}
