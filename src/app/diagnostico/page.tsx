import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { SUPABASE_URL, SUPABASE_ANON_KEY, serviceRoleKey } from "@/lib/env";

// Página temporal para revisar la conexión. No muestra claves ni datos sensibles.
export default async function Page() {
  const supabase = await createClient();
  const nombres = (await cookies()).getAll().map((c) => c.name).filter((n) => n.startsWith("sb-"));
  const { data: u, error: eu } = await supabase.auth.getUser();
  const { data: p, error: ep } = u.user
    ? await supabase.from("profiles").select("role").eq("id", u.user.id).maybeSingle()
    : { data: null, error: null };
  const filas: [string, string][] = [
    ["URL de Supabase", SUPABASE_URL ? new URL(SUPABASE_URL).host : "FALTA"],
    ["Clave anon", SUPABASE_ANON_KEY ? `${SUPABASE_ANON_KEY.length} caracteres, empieza con ${SUPABASE_ANON_KEY.slice(0, 3)}` : "FALTA"],
    ["Clave service_role", serviceRoleKey() ? `${serviceRoleKey().length} caracteres` : "FALTA"],
    ["Cookies de sesión", nombres.length ? nombres.join(", ") : "ninguna"],
    ["Usuario", u.user ? `sí (${u.user.email})` : `no${eu ? " · " + eu.message : ""}`],
    ["Perfil", p ? `sí, rol ${p.role}` : `no${ep ? " · " + ep.message : ""}`],
  ];
  return (
    <div className="p-4 flex flex-col gap-2">
      <h1 className="text-xl font-extrabold">Diagnóstico</h1>
      {filas.map(([k, v]) => <div key={k} className="tarjeta p-3 text-sm"><b>{k}:</b> {v}</div>)}
    </div>
  );
}
