import { Avatar } from "@/components/Avatar";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePerfil } from "@/lib/auth";
import { Aviso } from "@/components/Aviso";
import { Estado } from "@/components/Estado";
import { Progreso } from "@/components/Progreso";
import { TopBar } from "@/components/TopBar";
import { MapaVivo } from "@/components/MapaVivo";
import { SeguimientoVivo } from "@/components/SeguimientoVivo";
import { CENTROS, IVA, km, pesos, totales } from "@/lib/constants";
import { Recibo } from "@/components/Recibo";
import { aceptarCotizacion, calificar, cambiarEstado, pagar } from "../actions";
import { pagosReales, procesarPago } from "@/lib/pagos";

type Quote = {
  id: number; labor: number; materials: number; message: string; status: string;
  pro_id: string; pros: { rating: number; jobs_count: number; verified: boolean; bio: string | null; lat: number | null; lng: number | null; profiles: { full_name: string; phone: string | null; avatar_url?: string | null } };
};

const LLEGADA: Record<string, string> = {
  asignada: "Confirmó tu servicio", en_camino: "Va en camino", en_proceso: "Trabajando en tu servicio",
  terminada: "Terminó el trabajo", pagada: "Servicio completado",
};

export default async function Page({ params, searchParams }: PageProps<"/mis-servicios/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, user, perfil } = await requirePerfil();
  if (sp.payment_id && pagosReales()) await procesarPago(String(sp.payment_id), Number(id));
  const { data: r } = await supabase.from("requests").select("*").eq("id", Number(id)).single();
  if (!r || r.client_id !== user.id) notFound();
  const { data: quotesData } = await supabase.from("quotes")
    .select("id, labor, materials, message, status, pro_id, pros(rating, jobs_count, verified, bio, lat, lng, profiles(full_name, phone, avatar_url))")
    .eq("request_id", r.id);
  const quotes = ((quotesData ?? []) as unknown as Quote[]).sort((a, b) => (Number(a.labor) + Number(a.materials)) - (Number(b.labor) + Number(b.materials)));
  const elegida = quotes.find((x) => x.id === r.accepted_quote_id);
  const { data: review } = await supabase.from("reviews").select("stars").eq("request_id", r.id).maybeSingle();
  const cliente = r.lat != null ? { lat: r.lat as number, lng: r.lng as number } : null;
  const centro = CENTROS[r.city] ?? CENTROS.Tampico;
  const { data: cercanosData } = r.status === "abierta" && !quotes.length
    ? await supabase.from("pros").select("lat, lng").eq("verified", true).eq("available", true).contains("specialties", [r.specialty]).not("lat", "is", null).limit(20)
    : { data: [] };
  const cercanos = (cercanosData ?? []) as { lat: number | null; lng: number | null }[];
  const distancia = (p: { lat: number | null; lng: number | null }) =>
    cliente && p.lat != null && p.lng != null ? ` · ${km(cliente, { lat: p.lat, lng: p.lng }).toFixed(1)} km` : "";
  const aviso = <Aviso
    error={sp.error ?? (sp.pago === "error" ? "El pago no se completó. Puedes intentarlo de nuevo." : undefined)}
    ok={sp.ok ?? (sp.pago === "ok" ? "¡Pago recibido! Gracias." : sp.pago === "pendiente" ? "Tu pago está pendiente de confirmación." : undefined)} />;

  // ---------- Paso 2: maestros cerca de ti (cotizaciones) ----------
  if (r.status === "abierta" || r.status === "cancelada") {
    return (
      <div className="flex flex-col flex-1">
        <TopBar back="/mis-servicios" sub={`${r.specialty} · Paso 2 de 2`} title="Maestros cerca de ti" />
        <MapaVivo centro={cliente ?? centro} cliente={cliente} alto={200}
          cercanos={(quotes.length ? quotes.map((x) => x.pros) : cercanos).filter((p) => p.lat != null).map((p) => ({ lat: p.lat as number, lng: p.lng as number }))} />
        <div className="px-4 py-3.5 flex flex-col gap-2.5 flex-1">
          {aviso}
          {r.status === "cancelada" ? <div className="tarjeta p-4 text-sm text-gris">Cancelaste esta solicitud.</div> : (
            <div className="flex justify-between items-center text-[13px]">
              <span className="text-gris">{quotes.length} {quotes.length === 1 ? "maestro disponible" : "maestros disponibles"}</span>
              <span className="font-bold">Ordenar: Precio</span>
            </div>
          )}
          {r.status === "abierta" && !quotes.length && (
            <div className="tarjeta p-4 text-sm text-gris">Avisamos a los maestros verificados de {r.specialty} en {r.city}. Sus cotizaciones aparecerán aquí; vuelve en unos minutos.</div>
          )}
          {r.status === "abierta" && quotes.map((x) => (
            <div key={x.id} className="tarjeta p-3.5 flex flex-col gap-2.5">
              <div className="flex gap-3 items-center">
                <Avatar nombre={x.pros.profiles.full_name} url={x.pros.profiles.avatar_url} tam={52} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 font-bold text-[15px] flex-wrap">{x.pros.profiles.full_name}
                    {x.pros.verified && <span className="text-[11px] font-bold text-turquesa-osc bg-turquesa-claro px-2 py-0.5 rounded-full">Verificado</span>}</div>
                  <div className="text-xs text-gris">★ {Number(x.pros.rating).toFixed(1)} · {x.pros.jobs_count} trabajos{distancia(x.pros)}</div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-gris">Total</div>
                  <div className="font-extrabold">{pesos(totales(Number(x.labor), Number(x.materials)).total)}</div>
                </div>
              </div>
              <div className="flex gap-2">
                <form action={aceptarCotizacion} className="flex-1">
                  <input type="hidden" name="quote_id" value={x.id} />
                  <input type="hidden" name="request_id" value={r.id} />
                  <button className="btn-primario w-full text-sm">Contratar</button>
                </form>
                <Link href={`/maestros/${x.pro_id}?volver=${r.id}`} className="btn-secundario flex-1 text-sm">Ver perfil</Link>
              </div>
              <div className="text-xs text-gris">Mano de obra {pesos(Number(x.labor))} · Material {pesos(Number(x.materials))}{IVA > 0 ? ` · IVA incluido en el total` : ""}{x.message && ` · “${x.message}”`}</div>
            </div>
          ))}
          <details className="tarjeta p-4 text-sm">
            <summary className="font-bold cursor-pointer">Tu solicitud: {r.work_type}</summary>
            <p className="mt-2">{r.description}</p>
            <p className="text-gris mt-1">{r.address}, {r.city} · Para: {r.preferred_when}</p>
            {r.photos?.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {r.photos.map((u: string) => <a key={u} href={u} target="_blank"><img src={u} alt="Foto del problema" className="size-20 rounded-xl object-cover" /></a>)}
              </div>
            )}
          </details>
          {r.status === "abierta" && (
            <form action={cambiarEstado} className="text-center">
              <input type="hidden" name="request_id" value={r.id} />
              <input type="hidden" name="status" value="cancelada" />
              <button className="text-sm text-gris underline min-h-11">Cancelar solicitud</button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // ---------- Seguimiento y pago ----------
  const labor = Number(elegida?.labor ?? 0), mat = Number(elegida?.materials ?? 0);
  const nombre = elegida?.pros.profiles.full_name ?? "Tu maestro";
  // eslint-disable-next-line react-hooks/purity -- fecha del día para un recibo aún no pagado
  const fechaRecibo = new Date(r.paid_at ?? Date.now()).toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Mexico_City" });
  const tel = elegida?.pros.profiles.phone?.replace(/\D/g, "").slice(-10);
  return (
    <div className="flex flex-col flex-1">
      <TopBar back="/mis-servicios" sub={`Servicio #${r.id} · ${r.specialty}`} title="Seguimiento" right={<Estado status={r.status} />} />
      <div className="p-4 flex flex-col gap-3.5 flex-1">
        {aviso}
        <div className="rounded-2xl bg-marino text-white p-4 flex gap-3 items-center">
          <Avatar nombre={nombre} url={elegida?.pros.profiles.avatar_url} tam={52} />
          <div className="flex-1 min-w-0">
            {elegida ? <Link href={`/maestros/${elegida.pro_id}?volver=${r.id}`} className="font-bold text-[15px] underline underline-offset-2">{nombre}</Link> : <div className="font-bold text-[15px]">{nombre}</div>}
            <div className="text-[13px] text-[#C9D3E3]">{LLEGADA[r.status]}</div>
          </div>
          {tel && (
            <a href={`https://wa.me/52${tel}`} target="_blank" aria-label="Enviar mensaje por WhatsApp" className="size-11 rounded-full bg-white flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#12264A" strokeWidth="2" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" /></svg>
            </a>
          )}
        </div>
        {["asignada", "en_camino", "en_proceso"].includes(r.status) && (
          <SeguimientoVivo requestId={r.id} cliente={cliente} centro={centro} enCamino={r.status === "en_camino"} />
        )}
        <Progreso status={r.status} />
        {(r.work_photos ?? []).length > 0 && (
          <section className="tarjeta p-4 flex flex-col gap-2">
            <h2 className="font-bold text-[15px]">Fotos del trabajo realizado</h2>
            <div className="grid grid-cols-3 gap-2">
              {(r.work_photos as string[]).map((u) => (
                <a key={u} href={u} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="Trabajo realizado" className="aspect-square w-full rounded-xl object-cover" />
                </a>
              ))}
            </div>
          </section>
        )}
        <Recibo folio={r.id} fecha={fechaRecibo} cliente={perfil.full_name || "Cliente"} servicio={r.work_type} especialidad={r.specialty}
          direccion={`${r.address}, ${r.city}, Tamps.`} maestro={nombre} labor={labor} materiales={mat} pagado={r.status === "pagada"}
          resumen={r.work_summary} detalle={r.materials_detail ?? []} />
        {r.status === "pagada" && !review && (
          <form action={calificar} className="tarjeta p-4 flex flex-col gap-3">
            <input type="hidden" name="request_id" value={r.id} />
            <fieldset>
              <legend className="text-sm font-bold mb-2">¿Cómo te fue con {nombre.split(" ")[0]}?</legend>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <label key={n} className="has-[:checked]:bg-naranja has-[:checked]:border-naranja size-11 rounded-xl border border-[#C9D3E3] flex items-center justify-center font-bold cursor-pointer">
                    <input type="radio" name="stars" value={n} defaultChecked={n === 5} className="sr-only" />{n}★
                  </label>
                ))}
              </div>
            </fieldset>
            <textarea className="campo !text-sm" name="comment" rows={2} placeholder="Comentario (opcional)" aria-label="Comentario" />
            <button className="btn-marino">Enviar calificación</button>
          </form>
        )}
        {review && <p className="text-sm text-gris text-center">Calificaste este servicio con {review.stars}★. ¡Gracias!</p>}
        {r.status === "asignada" && (
          <form action={cambiarEstado} className="text-center">
            <input type="hidden" name="request_id" value={r.id} />
            <input type="hidden" name="status" value="cancelada" />
            <button className="text-sm text-gris underline min-h-11">Cancelar servicio</button>
          </form>
        )}
      </div>
      <div className="sticky bottom-0 px-4 pt-3 pb-5 bg-white border-t border-linea">
        {r.status === "terminada" ? (
          <form action={pagar} className="flex flex-col gap-1.5">
            <input type="hidden" name="request_id" value={r.id} />
            <button className="btn-primario w-full !min-h-13 text-base">Confirmar trabajo y pagar {pesos(totales(labor, mat).total)}</button>
            <p className="text-[11px] text-gris text-center">{pagosReales() ? "Pago seguro con Mercado Pago: tarjeta, OXXO o transferencia." : "Modo prueba: el pago se simula."}</p>
          </form>
        ) : (
          <button disabled className="btn-primario w-full !min-h-13 text-base">
            {r.status === "pagada" ? "Pago liberado ✓" : "Confirmar trabajo y pagar"}
          </button>
        )}
      </div>
    </div>
  );
}
