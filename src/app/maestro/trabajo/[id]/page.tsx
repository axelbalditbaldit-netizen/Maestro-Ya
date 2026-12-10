import { notFound } from "next/navigation";
import { requirePerfil } from "@/lib/auth";
import { Aviso } from "@/components/Aviso";
import { Estado } from "@/components/Estado";
import { Progreso } from "@/components/Progreso";
import { TopBar } from "@/components/TopBar";
import { CENTROS, COMISION, pesos } from "@/lib/constants";
import { CompartirUbicacion } from "@/components/CompartirUbicacion";
import { cambiarEstado } from "@/app/mis-servicios/actions";
import { FotosTrabajo, MIN_FOTOS } from "@/components/FotosTrabajo";
import { NotaTrabajo } from "@/components/NotaTrabajo";

const SIGUIENTE: Record<string, [string, string]> = {
  asignada: ["en_camino", "Voy en camino"],
  en_camino: ["en_proceso", "Llegué, empiezo el trabajo"],
  en_proceso: ["terminada", "Terminé el trabajo"],
};

export default async function Page({ params, searchParams }: PageProps<"/maestro/trabajo/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, user } = await requirePerfil("maestro");
  const { data: r } = await supabase.from("requests")
    .select("*, profiles!requests_client_id_fkey(full_name, phone), quotes!requests_accepted_quote_id_fkey(labor, materials)")
    .eq("id", Number(id)).single();
  if (!r || r.pro_id !== user.id) notFound();
  const cliente = r.profiles as { full_name: string; phone: string | null } | null;
  const cot = r.quotes as { labor: number; materials: number } | null;
  const sig = SIGUIENTE[r.status];
  const labor = Number(cot?.labor ?? 0);
  const fotos: string[] = r.work_photos ?? [];
  const materiales = Number(cot?.materials ?? 0);
  const detalle = (r.materials_detail ?? []) as { nombre: string; cantidad: number; precio: number }[];
  const notaLista = (r.work_summary ?? "").trim().length >= 10 && (materiales === 0 || detalle.length > 0);
  const faltanFotos = sig?.[0] === "terminada" && fotos.length < MIN_FOTOS;
  const faltaNota = sig?.[0] === "terminada" && !notaLista;

  return (
    <div className="flex flex-col flex-1">
      <TopBar back="/maestro#trabajos" sub={`Servicio #${r.id} · ${r.specialty}`} title={r.work_type} right={<Estado status={r.status} />} />
      <div className="p-4 flex flex-col gap-3.5 flex-1">
      <Aviso error={sp.error} ok={sp.ok} />
      <section className="tarjeta p-5 flex flex-col gap-2">
        <p>{r.description}</p>
        <p className="text-sm"><b>Dirección:</b> {r.address}, {r.city}</p>
        <p className="text-sm"><b>Cliente:</b> {cliente?.full_name}
          {cliente?.phone && <> · <a className="font-bold text-naranja-osc" href={`https://wa.me/52${cliente.phone.replace(/\D/g, "").slice(-10)}`} target="_blank">WhatsApp</a></>}</p>
      </section>
      {["asignada", "en_camino", "en_proceso"].includes(r.status) && (
        <CompartirUbicacion requestId={r.id} proId={user.id} auto={r.status === "en_camino"}
          cliente={r.lat != null ? { lat: r.lat, lng: r.lng } : null} centro={CENTROS[r.city] ?? CENTROS.Tampico} />
      )}
      <Progreso status={r.status} />
      <section className="tarjeta p-5 text-sm flex flex-col gap-2">
        <div className="flex justify-between"><span className="text-gris">Mano de obra</span><span>{pesos(labor)}</span></div>
        <div className="flex justify-between"><span className="text-gris">Comisión MaestroYa ({COMISION * 100}%)</span><span>−{pesos(labor * COMISION)}</span></div>
        <div className="flex justify-between"><span className="text-gris">Material</span><span>{pesos(Number(cot?.materials ?? 0))}</span></div>
        <div className="flex justify-between border-t border-linea pt-2 font-extrabold text-base"><span>Recibes</span><span>{pesos(labor * (1 - COMISION) + Number(cot?.materials ?? 0))}</span></div>
      </section>
      {["en_camino", "en_proceso"].includes(r.status) && <FotosTrabajo requestId={r.id} userId={user.id} inicial={fotos} />}
      {["en_camino", "en_proceso"].includes(r.status) && (
        <NotaTrabajo requestId={r.id} materialesCotizados={materiales} resumenInicial={r.work_summary ?? ""} itemsIniciales={detalle} />
      )}
      {r.status === "terminada" && fotos.length > 0 && (
        <section className="tarjeta p-5 flex flex-col gap-2">
          <h2 className="font-bold">Fotos del trabajo ({fotos.length})</h2>
          <div className="grid grid-cols-3 gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {fotos.map((u) => <img key={u} src={u} alt="Trabajo realizado" className="aspect-square w-full rounded-xl object-cover" />)}
          </div>
        </section>
      )}
      {sig && (
        <form action={cambiarEstado}>
          <input type="hidden" name="request_id" value={r.id} />
          <input type="hidden" name="status" value={sig[0]} />
          <button className="btn-primario w-full" disabled={faltanFotos || faltaNota}>{faltanFotos ? `Sube ${MIN_FOTOS - fotos.length} foto${MIN_FOTOS - fotos.length > 1 ? "s" : ""} más para terminar` : faltaNota ? "Guarda la nota del trabajo para terminar" : sig[1]}</button>
        </form>
      )}
      {r.status === "terminada" && <p className="text-sm text-gris text-center">Esperando que el cliente confirme el trabajo para liberar tu pago.</p>}
      </div>
    </div>
  );
}
