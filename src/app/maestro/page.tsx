import Link from "next/link";
import { requirePerfil } from "@/lib/auth";
import { Aviso } from "@/components/Aviso";
import { Estado } from "@/components/Estado";
import { COMISION, pesos } from "@/lib/constants";
import { cambiarDisponibilidad, enviarCotizacion } from "./actions";

export default async function Page({ searchParams }: PageProps<"/maestro">) {
  const sp = await searchParams;
  const { supabase, user, perfil } = await requirePerfil("maestro");
  const { data: pro } = await supabase.from("pros").select("*").eq("id", user.id).single();
  const { data: misCot } = await supabase.from("quotes").select("request_id").eq("pro_id", user.id);
  const yaCotice = new Set((misCot ?? []).map((x) => x.request_id));

  const { data: abiertas } = pro?.verified
    ? await supabase.from("requests").select("*").eq("status", "abierta").in("specialty", pro.specialties)
        .order("created_at", { ascending: false }).limit(30)
    : { data: [] };
  const nuevas = (abiertas ?? []).filter((r) => !yaCotice.has(r.id))
    .sort((a, b) => Number(b.city === perfil.city) - Number(a.city === perfil.city));

  const { data: trabajos } = await supabase.from("requests")
    .select("id, work_type, specialty, city, status, quotes!requests_accepted_quote_id_fkey(labor, materials)")
    .eq("pro_id", user.id).order("created_at", { ascending: false });
  type T = { id: number; work_type: string; specialty: string; city: string; status: string; quotes: { labor: number; materials: number } | null };
  const lista = (trabajos ?? []) as unknown as T[];
  const ganado = lista.filter((t) => t.status === "pagada").reduce((s, t) => s + Number(t.quotes?.labor ?? 0) * (1 - COMISION), 0);

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-3xl bg-marino text-white p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <p className="text-sm text-[#C9D3E3]">Hola, {perfil.full_name.split(" ")[0]}</p>
            <h1 className="text-2xl font-extrabold">Panel del maestro</h1>
          </div>
          <form action={cambiarDisponibilidad}>
            <input type="hidden" name="available" value={pro?.available ? "false" : "true"} />
            <button className={`btn !min-h-11 rounded-full text-sm ${pro?.available ? "bg-turquesa text-[#06302D]" : "bg-gris text-white"}`}>
              {pro?.available ? "Disponible" : "No disponible"}
            </button>
          </form>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[["Ganado", pesos(ganado)], ["Trabajos", String(pro?.jobs_count ?? 0)], ["Calificación", `★ ${Number(pro?.rating ?? 0).toFixed(1)}`]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-marino-2 p-3"><div className="text-xs text-[#C9D3E3]">{k}</div><div className="font-extrabold text-lg">{v}</div></div>
          ))}
        </div>
      </section>
      <Aviso error={sp.error} ok={sp.ok} />

      {!pro?.verified && (
        <div className="rounded-2xl bg-naranja-claro text-[#7A3600] p-5 text-sm">
          <b>Tu cuenta está en revisión.</b> El equipo de MaestroYa verificará tu identidad y referencias. Cuando te aprueben verás aquí las solicitudes de {pro?.specialties.join(", ")}.
        </div>
      )}

      {lista.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">Mis trabajos</h2>
          {lista.map((t) => (
            <Link key={t.id} href={`/maestro/trabajo/${t.id}`} className="tarjeta p-4 flex items-center justify-between gap-3 hover:ring-2 hover:ring-naranja">
              <div><div className="font-bold">{t.work_type}</div><div className="text-sm text-gris">{t.specialty} · {t.city}</div></div>
              <Estado status={t.status} />
            </Link>
          ))}
        </section>
      )}

      {pro?.verified && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">Solicitudes nuevas ({nuevas.length})</h2>
          {!nuevas.length && <div className="tarjeta p-5 text-sm text-gris">No hay solicitudes nuevas de tus especialidades por ahora.</div>}
          {nuevas.map((r) => (
            <div key={r.id} className="tarjeta p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold text-naranja-osc bg-naranja-claro px-2.5 py-1 rounded-full">{r.specialty}</span>
                <span className="text-xs text-gris">{r.city} · {r.preferred_when}</span>
              </div>
              <div><div className="font-bold">{r.work_type}</div><p className="text-sm text-gris">{r.description}</p></div>
              {r.photos?.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.photos.map((u: string) => <a key={u} href={u} target="_blank"><img src={u} alt="Foto del problema" className="size-20 rounded-xl object-cover" /></a>)}
                </div>
              )}
              <details className="group">
                <summary className="btn-primario cursor-pointer list-none group-open:hidden">Enviar cotización</summary>
                <form action={enviarCotizacion} className="grid sm:grid-cols-2 gap-3 pt-1">
                  <input type="hidden" name="request_id" value={r.id} />
                  <label><span className="etiqueta">Mano de obra (MXN)</span><input className="campo" name="labor" type="number" min="1" step="1" required /></label>
                  <label><span className="etiqueta">Material (MXN)</span><input className="campo" name="materials" type="number" min="0" step="1" defaultValue="0" /></label>
                  <label className="sm:col-span-2"><span className="etiqueta">Mensaje para el cliente</span><input className="campo" name="message" maxLength={300} placeholder="Ej. Puedo ir hoy a las 5 p. m." /></label>
                  <p className="sm:col-span-2 text-xs text-gris">MaestroYa cobra una comisión del {COMISION * 100}% sobre la mano de obra.</p>
                  <button className="btn-primario sm:col-span-2">Enviar cotización</button>
                </form>
              </details>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
