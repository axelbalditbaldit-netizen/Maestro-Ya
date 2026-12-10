import Link from "next/link";
import { requirePerfil } from "@/lib/auth";
import { Aviso } from "@/components/Aviso";
import { Estado } from "@/components/Estado";
import { Ignorable } from "@/components/Ignorable";
import { ZonaMaestro } from "@/components/ZonaMaestro";
import { COMISION, pesos } from "@/lib/constants";
import { cambiarDisponibilidad, desconectarMP, enviarCotizacion } from "./actions";
import { splitDisponible } from "@/lib/pagos";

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
  const ganado = lista.filter((t) => t.status === "pagada").reduce((s, t) => s + Number(t.quotes?.labor ?? 0) * (1 - COMISION) + Number(t.quotes?.materials ?? 0), 0);

  return (
    <div className="flex flex-col flex-1">
      <ZonaMaestro activo={!!pro?.available} />
      <section className="bg-marino text-white px-5 pt-7 pb-5 flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[13px] text-[#C9D3E3]">Hola, {perfil.full_name.split(" ")[0]}</div>
            <h1 className="text-[22px] font-extrabold">Panel del maestro</h1>
          </div>
          <form action={cambiarDisponibilidad}>
            <input type="hidden" name="available" value={pro?.available ? "false" : "true"} />
            <button className={`h-11 px-3.5 rounded-full text-[13px] font-bold ${pro?.available ? "bg-turquesa text-[#06302D]" : "bg-gris text-white"}`}>
              {pro?.available ? "Disponible" : "No disponible"}
            </button>
          </form>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {[["Ganado", pesos(ganado)], ["Trabajos", String(pro?.jobs_count ?? 0)], ["Calificación", `★ ${Number(pro?.rating ?? 0).toFixed(1)}`]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-marino-2 p-2.5"><div className="text-[11px] text-[#C9D3E3]">{k}</div><div className="font-extrabold text-[17px] truncate">{v}</div></div>
          ))}
        </div>
      </section>

      <div className="p-4 flex flex-col gap-3 flex-1">
        <Aviso error={sp.error} ok={sp.ok} />
        {splitDisponible() && (pro?.mp_connected ? (
          <div className="tarjeta p-4 flex items-center gap-3 text-sm">
            <span className="size-10 rounded-full bg-turquesa-claro text-turquesa-osc font-extrabold flex items-center justify-center shrink-0" aria-hidden="true">✓</span>
            <div className="flex-1"><b>Cobras directo en tu Mercado Pago.</b><div className="text-xs text-gris">Al pagar el cliente, recibes mano de obra menos {COMISION * 100}% más el material.</div></div>
            <form action={desconectarMP}><button className="text-xs text-gris underline min-h-11">Desconectar</button></form>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#E8F1FF] p-4 flex flex-col gap-2.5 text-sm text-marino">
            <div><b>Recibe tus pagos al instante.</b> Conecta tu cuenta de Mercado Pago: cuando el cliente pague, tu parte (mano de obra menos {COMISION * 100}% más el material) cae directo en tu cuenta.</div>
            <a href="/api/mercadopago/conectar" className="btn-marino text-sm">Conectar Mercado Pago</a>
          </div>
        ))}
        {!pro?.verified && (
          <div className="rounded-2xl bg-naranja-claro text-[#7A3600] p-4 text-sm">
            <b>Tu cuenta está en revisión.</b> El equipo de MaestroYa verificará tu identidad y referencias. Cuando te aprueben verás aquí las solicitudes de {pro?.specialties.join(", ")}.
          </div>
        )}

        {pro?.verified && (
          <>
            <h2 className="text-base font-bold">Solicitudes nuevas cerca de ti</h2>
            {!nuevas.length && <div className="tarjeta p-4 text-sm text-gris">No hay solicitudes nuevas de tus especialidades por ahora.</div>}
            {nuevas.map((r) => (
              <Ignorable key={r.id} id={r.id} form={
                <form action={enviarCotizacion} className="grid grid-cols-2 gap-2.5 pt-1">
                  <input type="hidden" name="request_id" value={r.id} />
                  <label><span className="etiqueta !text-xs">Mano de obra (MXN)</span><input className="campo" name="labor" type="number" min="1" step="1" required /></label>
                  <label><span className="etiqueta !text-xs">Material (MXN)</span><input className="campo" name="materials" type="number" min="0" step="1" defaultValue="0" /></label>
                  <label className="col-span-2"><span className="etiqueta !text-xs">Mensaje para el cliente</span><input className="campo" name="message" maxLength={300} placeholder="Ej. Puedo ir hoy a las 5 p. m." /></label>
                  <p className="col-span-2 text-[11px] text-gris">MaestroYa cobra {COMISION * 100}% de la mano de obra.</p>
                  <button className="btn-primario col-span-2 text-sm">Enviar cotización</button>
                </form>
              }>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-xs font-bold text-naranja-osc bg-naranja-claro px-2.5 py-1 rounded-full">{r.specialty}</span>
                  <span className="text-xs text-gris">{r.city} · {r.preferred_when}</span>
                </div>
                <div className="font-bold text-[15px]">{r.work_type}</div>
                <p className="text-[13px] text-gris">{r.description}</p>
                {r.photos?.length > 0 && (
                  <div className="flex gap-2 flex-wrap">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {r.photos.map((u: string) => <a key={u} href={u} target="_blank"><img src={u} alt="Foto del problema" className="size-16 rounded-lg object-cover" /></a>)}
                  </div>
                )}
              </Ignorable>
            ))}
          </>
        )}

        <h2 id="trabajos" className="text-base font-bold mt-2 scroll-mt-4">Mis trabajos</h2>
        {!lista.length && <div className="tarjeta p-4 text-sm text-gris">Cuando un cliente acepte tu cotización, el trabajo aparecerá aquí.</div>}
        {lista.map((t) => (
          <Link key={t.id} href={`/maestro/trabajo/${t.id}`} className="tarjeta p-3.5 flex items-center justify-between gap-3 hover:ring-2 hover:ring-naranja">
            <div className="min-w-0"><div className="font-bold text-[15px]">{t.work_type}</div><div className="text-[13px] text-gris">{t.specialty} · {t.city}</div></div>
            <Estado status={t.status} />
          </Link>
        ))}
      </div>
    </div>
  );
}
