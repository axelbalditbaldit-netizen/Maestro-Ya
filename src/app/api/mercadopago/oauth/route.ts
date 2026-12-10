import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { getPerfil } from "@/lib/auth";
import { conectarMaestro, siteUrl } from "@/lib/pagos";

// Mercado Pago regresa aquí con el código de autorización del maestro
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const jar = await cookies();
  const guardado = jar.get("mp_state")?.value ?? "";
  jar.delete("mp_state");
  const { perfil } = await getPerfil();
  const volver = (m: string, ok = false) => NextResponse.redirect(`${siteUrl()}/maestro?${ok ? "ok" : "error"}=${encodeURIComponent(m)}`);
  if (!perfil || perfil.role !== "maestro" || !code || !state || guardado !== `${state}.${perfil.id}`) {
    return volver("No se pudo conectar tu cuenta. Intenta de nuevo.");
  }
  try {
    await conectarMaestro(perfil.id, code);
  } catch {
    return volver("Mercado Pago no aceptó la conexión. Intenta de nuevo.");
  }
  return volver("¡Listo! Tus pagos llegarán directo a tu Mercado Pago.", true);
}
