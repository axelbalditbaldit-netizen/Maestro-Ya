import { redirect } from "next/navigation";
import { requirePerfil } from "@/lib/auth";
import { Estado } from "@/components/Estado";
import { COMISION, pesos } from "@/lib/constants";
import { cancelarServicio, marcarPagoMaestro, verificarMaestro } from "./actions";

type Pro = { id: string; specialties: string[]; bio: string; verified: boolean; rating: number; jobs_count: number;
  profiles: { full_name: string; phone: string | null; city: string | null; created_at: string } };
type Req = { id: number; specialty: string; work_type: string; city: string; status: string; created_at: string; paid_amount: number | null; payout_done: boolean;
  cliente: { full_name: string } | null; maestro: { profiles: { full_name: string; phone: string | null } } | null; quotes: { labor: number; materials: number } | null };

export default async function Page({ searchParams }: PageProps<"/admin">) {
  const sp = await searchParams;
  const { supabase, perfil } = await requirePerfil("admin");
  if (perfil.role !== "admin") redirect("/");
  const tab = String(sp.tab ?? "maestros");

  const { data: prosData } = await supabase.from("pros")
    .select("id, specialties, bio, verified, rating, jobs_count, profiles(full_name, phone, city, created_at)");
  const pros = (prosData ?? []) as unknown as Pro[];
  const pendientes = pros.filter((p) => !p.verified);

  const { data: reqData } = await supabase.from("requests")
    .select("id, specialty, work_type, city, status, created_at, paid_amount, payout_done, cliente:profiles!requests_client_id_fkey(full_name), maestro:pros!requests_pro_id_fkey(profiles(full_name, phone)), quotes!requests_accepted_quote_id_fkey(labor, materials)")
    .order("created_at", { ascending: false }).limit(100);
  const reqs = (reqData ?? []) as unknown as Req[];
  const pagadas = reqs.filter((r) => r.status === "pagada");
  const comision = pagadas.reduce((s, r) => s + Number(r.quotes?.labor ?? 0) * COMISION, 0);
  const porPagar = pagadas.filter((r) => !r.payout_done);

  const tabs = [["maestros", `Maestros (${pendientes.length} por revisar)`], ["servicios", "Servicios"], ["pagos", `Pagos a maestros (${porPagar.length})`]];

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6">
      <h1 className="text-2xl font-extrabold">Panel de administración</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[["Maestros verificados", String(pros.length - pendientes.length)], ["Servicios", String(reqs.length)], ["Servicios pagados", String(pagadas.length)], ["Comisión ganada", pesos(comision)]].map(([k, v]) => (
          <div key={k} className="tarjeta p-4"><div className="text-xs text-gris">{k}</div><div className="text-xl font-extrabold">{v}</div></div>
        ))}
      </div>
      <nav className="flex gap-2 flex-wrap">
        {tabs.map(([k, l]) => <a key={k} href={`/admin?tab=${k}`} className={tab === k ? "btn-marino" : "btn-secundario"}>{l}</a>)}
      </nav>

      {tab === "maestros" && (
        <section className="flex flex-col gap-3">
          {!pros.length && <div className="tarjeta p-5 text-gris text-sm">Aún no hay maestros registrados.</div>}
          {[...pendientes, ...pros.filter((p) => p.verified)].map((p) => (
            <div key={p.id} className="tarjeta p-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="font-bold flex items-center gap-2 flex-wrap">{p.profiles.full_name}
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${p.verified ? "bg-turquesa-claro text-turquesa-osc" : "bg-naranja-claro text-[#7A3600]"}`}>{p.verified ? "Verificado" : "Por revisar"}</span></div>
                <div className="text-sm text-gris">{p.specialties.join(", ")} · {p.profiles.city ?? "Sin ciudad"} · {p.profiles.phone ?? "Sin teléfono"} · ★ {Number(p.rating).toFixed(1)} ({p.jobs_count})</div>
                {p.bio && <p className="text-sm mt-1">{p.bio}</p>}
              </div>
              <form action={verificarMaestro}>
                <input type="hidden" name="pro_id" value={p.id} />
                <input type="hidden" name="verified" value={p.verified ? "false" : "true"} />
                <button className={p.verified ? "btn-secundario" : "btn-primario"}>{p.verified ? "Quitar verificación" : "Verificar"}</button>
              </form>
            </div>
          ))}
        </section>
      )}

      {tab === "servicios" && (
        <section className="tarjeta overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-gris"><tr><th className="p-3">#</th><th className="p-3">Servicio</th><th className="p-3">Cliente</th><th className="p-3">Maestro</th><th className="p-3">Total</th><th className="p-3">Estado</th><th className="p-3"></th></tr></thead>
            <tbody>
              {reqs.map((r) => (
                <tr key={r.id} className="border-t border-linea">
                  <td className="p-3">{r.id}</td>
                  <td className="p-3"><div className="font-bold">{r.work_type}</div><div className="text-gris">{r.specialty} · {r.city}</div></td>
                  <td className="p-3">{r.cliente?.full_name}</td>
                  <td className="p-3">{r.maestro?.profiles.full_name ?? "—"}</td>
                  <td className="p-3 whitespace-nowrap">{r.quotes ? pesos(Number(r.quotes.labor) + Number(r.quotes.materials)) : "—"}</td>
                  <td className="p-3"><Estado status={r.status} /></td>
                  <td className="p-3">{!["pagada", "cancelada"].includes(r.status) && (
                    <form action={cancelarServicio}><input type="hidden" name="request_id" value={r.id} /><button className="text-gris underline min-h-11">Cancelar</button></form>
                  )}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!reqs.length && <p className="p-5 text-gris">Aún no hay servicios.</p>}
        </section>
      )}

      {tab === "pagos" && (
        <section className="flex flex-col gap-3">
          <p className="text-sm text-gris">Servicios pagados por el cliente. Transfiere al maestro lo que le corresponde (mano de obra menos {COMISION * 100}% más material) y márcalo como pagado. Los maestros con Mercado Pago conectado reciben su parte automáticamente y no aparecen aquí.</p>
          {!porPagar.length && <div className="tarjeta p-5 text-gris text-sm">No hay pagos pendientes a maestros.</div>}
          {porPagar.map((r) => {
            const labor = Number(r.quotes?.labor ?? 0), mat = Number(r.quotes?.materials ?? 0);
            return (
              <div key={r.id} className="tarjeta p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1">
                  <div className="font-bold">#{r.id} · {r.work_type} · {r.maestro?.profiles.full_name}</div>
                  <div className="text-sm text-gris">Cobrado {pesos(Number(r.paid_amount ?? labor + mat))} · Comisión {pesos(labor * COMISION)} · Tel. {r.maestro?.profiles.phone ?? "—"}</div>
                </div>
                <div className="text-right"><div className="text-xs text-gris">Pagar al maestro</div><div className="font-extrabold text-lg">{pesos(labor * (1 - COMISION) + mat)}</div></div>
                <form action={marcarPagoMaestro}><input type="hidden" name="request_id" value={r.id} /><button className="btn-marino">Marcar como pagado</button></form>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
