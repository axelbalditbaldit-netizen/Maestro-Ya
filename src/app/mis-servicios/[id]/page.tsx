import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePerfil } from "@/lib/auth";
import { Estado } from "@/components/Estado";
import { Aviso } from "@/components/Aviso";
import { Progreso } from "@/components/Progreso";
import { pesos } from "@/lib/constants";
import { aceptarCotizacion, calificar, cambiarEstado, pagar } from "../actions";
import { pagosReales, procesarPago } from "@/lib/pagos";

type Quote = {
  id: number; labor: number; materials: number; message: string; status: string;
  pro_id: string; pros: { rating: number; jobs_count: number; verified: boolean; profiles: { full_name: string; phone: string | null } };
};

export default async function Page({ params, searchParams }: PageProps<"/mis-servicios/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase, user } = await requirePerfil();
  // Al volver de Mercado Pago, confirmamos el pago de inmediato (el webhook también lo hace).
  if (sp.payment_id && pagosReales()) await procesarPago(String(sp.payment_id));
  const { data: r } = await supabase.from("requests").select("*").eq("id", Number(id)).single();
  if (!r || r.client_id !== user.id) notFound();
  const { data: quotesData } = await supabase.from("quotes")
    .select("id, labor, materials, message, status, pro_id, pros(rating, jobs_count, verified, profiles(full_name, phone))")
    .eq("request_id", r.id).order("labor");
  const quotes = (quotesData ?? []) as unknown as Quote[];
  const elegida = quotes.find((x) => x.id === r.accepted_quote_id);
  const { data: review } = await supabase.from("reviews").select("stars").eq("request_id", r.id).maybeSingle();

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-4">
      <Link href="/mis-servicios" className="text-sm text-gris">← Mis servicios</Link>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-gris">Servicio #{r.id} · {r.specialty}</p>
          <h1 className="text-2xl font-extrabold">{r.work_type}</h1>
        </div>
        <Estado status={r.status} />
      </div>
      <Aviso error={sp.error ?? (sp.pago === "error" ? "El pago no se completó. Puedes intentarlo de nuevo." : undefined)} ok={sp.ok ?? (sp.pago === "ok" ? "¡Pago recibido! Gracias." : sp.pago === "pendiente" ? "Tu pago está pendiente de confirmación." : undefined)} />

      <section className="tarjeta p-5 flex flex-col gap-3">
        <p>{r.description}</p>
        <p className="text-sm text-gris">{r.address}, {r.city} · Para: {r.preferred_when}</p>
        {r.photos?.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {r.photos.map((u: string) => <a key={u} href={u} target="_blank"><img src={u} alt="Foto del problema" className="size-24 rounded-xl object-cover" /></a>)}
          </div>
        )}
      </section>

      {r.status === "abierta" && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-bold">Cotizaciones recibidas ({quotes.length})</h2>
          {!quotes.length && <div className="tarjeta p-5 text-gris text-sm">Estamos avisando a los maestros verificados de {r.specialty} en {r.city}. Las cotizaciones aparecerán aquí.</div>}
          {quotes.map((x) => (
            <div key={x.id} className="tarjeta p-4 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="size-12 rounded-full bg-marino text-white font-extrabold flex items-center justify-center" aria-hidden="true">
                  {x.pros.profiles.full_name.split(" ").map((s) => s[0]).slice(0, 2).join("")}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold flex items-center gap-2 flex-wrap">{x.pros.profiles.full_name}
                    {x.pros.verified && <span className="text-[11px] font-bold text-turquesa-osc bg-turquesa-claro px-2 py-0.5 rounded-full">Verificado</span>}</div>
                  <div className="text-xs text-gris">★ {Number(x.pros.rating).toFixed(1)} · {x.pros.jobs_count} trabajos</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-gris">Total</div>
                  <div className="font-extrabold text-lg">{pesos(Number(x.labor) + Number(x.materials))}</div>
                </div>
              </div>
              <div className="text-sm text-gris">Mano de obra {pesos(Number(x.labor))} · Material {pesos(Number(x.materials))}{x.message && ` · “${x.message}”`}</div>
              <form action={aceptarCotizacion}>
                <input type="hidden" name="quote_id" value={x.id} />
                <input type="hidden" name="request_id" value={r.id} />
                <button className="btn-primario w-full">Contratar a {x.pros.profiles.full_name.split(" ")[0]}</button>
              </form>
            </div>
          ))}
        </section>
      )}

      {elegida && (
        <section className="flex flex-col gap-3">
          <div className="rounded-2xl bg-marino text-white p-4 flex items-center gap-3">
            <div className="size-12 rounded-full bg-naranja text-marino font-extrabold flex items-center justify-center" aria-hidden="true">
              {elegida.pros.profiles.full_name.split(" ").map((s) => s[0]).slice(0, 2).join("")}
            </div>
            <div className="flex-1">
              <div className="font-bold">{elegida.pros.profiles.full_name}</div>
              <div className="text-sm text-[#C9D3E3]">Tu maestro para este servicio</div>
            </div>
            {elegida.pros.profiles.phone && (
              <a className="btn bg-white text-marino !min-h-10 text-sm" href={`https://wa.me/52${elegida.pros.profiles.phone.replace(/\D/g, "").slice(-10)}`} target="_blank">WhatsApp</a>
            )}
          </div>
          <Progreso status={r.status} />
          <div className="tarjeta p-5 flex flex-col gap-2 text-sm">
            <h2 className="font-bold text-base">Resumen de pago</h2>
            <div className="flex justify-between"><span className="text-gris">Mano de obra</span><span>{pesos(Number(elegida.labor))}</span></div>
            <div className="flex justify-between"><span className="text-gris">Material</span><span>{pesos(Number(elegida.materials))}</span></div>
            <div className="flex justify-between border-t border-linea pt-2 font-extrabold text-base"><span>Total</span><span>{pesos(Number(elegida.labor) + Number(elegida.materials))}</span></div>
            <p className="rounded-xl bg-turquesa-claro text-turquesa-osc p-3 text-xs">Pago protegido: el dinero se libera al maestro cuando confirmes que el trabajo quedó listo.</p>
          </div>
          {r.status === "terminada" && (
            <form action={pagar} className="flex flex-col gap-2">
              <input type="hidden" name="request_id" value={r.id} />
              <button className="btn-primario w-full">Confirmar trabajo y pagar {pesos(Number(elegida.labor) + Number(elegida.materials))}</button>
              <p className="text-xs text-gris text-center">{pagosReales() ? "Pagarás de forma segura con Mercado Pago (tarjeta, OXXO o transferencia)." : "Modo prueba: el pago se simula."}</p>
            </form>
          )}
          {r.status === "pagada" && !review && (
            <form action={calificar} className="tarjeta p-5 flex flex-col gap-3">
              <input type="hidden" name="request_id" value={r.id} />
              <fieldset>
                <legend className="etiqueta">¿Cómo te fue con el maestro?</legend>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <label key={n} className="has-[:checked]:bg-naranja has-[:checked]:border-naranja size-11 rounded-xl border border-[#C9D3E3] flex items-center justify-center font-bold cursor-pointer">
                      <input type="radio" name="stars" value={n} defaultChecked={n === 5} className="sr-only" />{n}★
                    </label>
                  ))}
                </div>
              </fieldset>
              <textarea className="campo" name="comment" rows={2} placeholder="Comentario (opcional)" aria-label="Comentario" />
              <button className="btn-marino">Enviar calificación</button>
            </form>
          )}
          {review && <p className="text-sm text-gris text-center">Calificaste este servicio con {review.stars}★. ¡Gracias!</p>}
        </section>
      )}

      {["abierta", "asignada"].includes(r.status) && (
        <form action={cambiarEstado} className="text-center">
          <input type="hidden" name="request_id" value={r.id} />
          <input type="hidden" name="status" value="cancelada" />
          <button className="text-sm text-gris underline min-h-11">Cancelar solicitud</button>
        </form>
      )}
    </div>
  );
}
