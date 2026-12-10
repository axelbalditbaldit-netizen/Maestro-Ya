import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getPerfil } from "@/lib/auth";
import { splitDisponible, urlConexion, siteUrl } from "@/lib/pagos";

// El maestro inicia la conexión de su cuenta de Mercado Pago
export async function GET() {
  const { perfil } = await getPerfil();
  if (!perfil || perfil.role !== "maestro") return NextResponse.redirect(`${siteUrl()}/entrar`);
  if (!splitDisponible()) return NextResponse.redirect(`${siteUrl()}/maestro?error=${encodeURIComponent("La conexión con Mercado Pago aún no está activada.")}`);
  const state = crypto.randomUUID();
  (await cookies()).set("mp_state", `${state}.${perfil.id}`, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 600, path: "/" });
  return NextResponse.redirect(urlConexion(state));
}
