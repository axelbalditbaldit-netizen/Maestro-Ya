/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePerfil } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { TopBar } from "@/components/TopBar";
import { Avatar } from "@/components/Avatar";
import { ESPECIALIDADES, pesos, totales } from "@/lib/constants";
import { aceptarCotizacion } from "@/app/mis-servicios/actions";

type Opinion = { stars: number; comment: string | null; created_at: string; profiles: { full_name: string } | null };

function corto(nombre?: string | null) {
  const p = (nombre ?? "").trim().split(/\s+/).filter(Boolean);
  if (!p.length) return "Cliente";
  return p.length > 1 ? `${p[0]} ${p[1][0]}.` : p[0];
}

function hace(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (d <= 0) return "Hoy";
  if (d === 1) return "Ayer";
  if (d < 7) return `Hace ${d} días`;
  if (d < 30) { const s = Math.floor(d / 7); return `Hace ${s} semana${s > 1 ? "s" : ""}`; }
  if (d < 365) { const m = Math.floor(d / 30); return `Hace ${m} mes${m > 1 ? "es" : ""}`; }
  const a = Math.floor(d / 365);
  return `Hace ${a} año${a > 1 ? "s" : ""}`;
}

function Estrellas({ n }: { n: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${n} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" fill={i <= n ? "#F5B301" : "#D9DEE7"}>
          <path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z" />
        </svg>
      ))}
    </span>
  );
}

export default async function Page({ params, searchParams }: PageProps<"/maestros/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requirePerfil();
  const { data: p } = await supabase.from("pros").select("*, profiles(full_name, city, avatar_url)").eq("id", id).single();
  if (!p) notFound();
  const perfil = p.profiles as { full_name: string; city: string | null; avatar_url: string | null };
  const volverId = /^\d+$/.test(String(sp.volver ?? "")) ? Number(sp.volver) : null;
  const volver = volverId ? `/mis-servicios/${volverId}` : sp.volver === "cuenta" ? "/cuenta" : "/mis-servicios";
  const { data: { user } } = await supabase.auth.getUser();
  const esMio = user?.id === id;
  const todas = sp.todas === "1";

  // Opiniones con el nombre corto del cliente y tiempo de respuesta (solo cifras resumidas)
  let opiniones: Opinion[] = [];
  let respuestaMin: number | null = null;
  try {
    const admin = createAdminClient();
    const [{ data: rv }, { data: qs }] = await Promise.all([
      admin.from("reviews").select("stars, comment, created_at, profiles!reviews_client_id_fkey(full_name)").eq("pro_id", id).order("created_at", { ascending: false }),
      admin.from("quotes").select("created_at, requests(created_at)").eq("pro_id", id).order("created_at", { ascending: false }).limit(50),
    ]);
    opiniones = (rv ?? []) as unknown as Opinion[];
    const mins = (qs ?? [])
      .map((x) => {
        const r = x.requests as unknown as { created_at: string } | null;
        return r ? (new Date(x.created_at).getTime() - new Date(r.created_at).getTime()) / 60000 : NaN;
      })
      .filter((m) => Number.isFinite(m) && m >= 0);
    if (mins.length) respuestaMin = Math.round(mins.reduce((a, b) => a + b, 0) / mins.length);
  } catch {
    const { data: rv } = await supabase.from("reviews").select("stars, comment, created_at").eq("pro_id", id).order("created_at", { ascending: false });
    opiniones = (rv ?? []).map((x) => ({ ...x, profiles: null }));
  }

  const satisfaccion = opiniones.length ? Math.round((opiniones.filter((o) => o.stars >= 4).length / opiniones.length) * 100) : null;
  const respuesta = respuestaMin == null ? null : respuestaMin < 60 ? `~${Math.max(1, respuestaMin)} min` : respuestaMin < 1440 ? `~${Math.round(respuestaMin / 60)} h` : `~${Math.round(respuestaMin / 1440)} días`;
  const galeria: string[] = p.gallery ?? [];
  const mostradas = todas ? opiniones : opiniones.slice(0, 3);

  // Si viene de una solicitud y este maestro ya cotizó, el botón contrata directo
  const { data: cot } = volverId
    ? await supabase.from("quotes").select("id, labor, materials, status, requests!inner(status)").eq("request_id", volverId).eq("pro_id", id).maybeSingle()
    : { data: null };
  const puedeContratar = cot && cot.status === "enviada" && (cot.requests as unknown as { status: string }).status === "abierta";
  const esp = ESPECIALIDADES.find((e) => e.name === p.specialties[0]);

  const datos = [
    satisfaccion != null && <span key="s"><b>{satisfaccion}%</b> satisfacción</span>,
    p.years_exp != null && <span key="a">Años de exp.: <b>{p.years_exp}</b></span>,
    respuesta && <span key="r">Tiempo de respuesta: <b>{respuesta}</b></span>,
  ].filter(Boolean);

  return (
    <div className="flex flex-col flex-1">
      <TopBar back={volver} sub="Perfil del maestro" title={perfil.full_name} />
      <div className="p-4 pb-28 flex flex-col gap-5">
        <section className="tarjeta p-4 flex flex-col gap-3">
          <div className="flex gap-3 items-start">
            <Avatar nombre={perfil.full_name} url={perfil.avatar_url} tam={76} />
            <div className="flex flex-col gap-2 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {p.verified && <span className="text-xs font-bold text-turquesa-osc bg-turquesa-claro px-2.5 py-1 rounded-full">Verificado</span>}
                <span className="text-sm text-gris">★ {Number(p.rating).toFixed(1)} · {p.jobs_count} trabajos{perfil.city ? ` · ${perfil.city}` : ""}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {p.specialties.map((s: string) => <span key={s} className="text-xs font-bold text-naranja-osc bg-naranja-claro px-2.5 py-1 rounded-full">{s}</span>)}
              </div>
            </div>
          </div>
          {p.bio ? <p className="text-sm leading-relaxed">{p.bio}</p> : <p className="text-sm text-gris">Este maestro aún no escribe su descripción.</p>}
          {datos.length > 0 && (
            <div className="flex flex-wrap gap-y-1 text-[13px] border-t border-linea pt-3">
              {datos.map((d, i) => <span key={i} className={i ? "pl-3 ml-3 border-l border-linea" : ""}>{d}</span>)}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-extrabold">Opiniones</h2>
          {!opiniones.length && <p className="text-sm text-gris">Todavía no tiene opiniones.</p>}
          {mostradas.map((o, i) => (
            <div key={i} className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <b className="text-sm">{corto(o.profiles?.full_name)}</b>
                <Estrellas n={o.stars} />
                <span className="ml-auto text-xs text-gris">{hace(o.created_at)}</span>
              </div>
              {o.comment ? <p className="text-sm">{o.comment}</p> : <p className="text-sm text-gris">Sin comentario.</p>}
            </div>
          ))}
          {!todas && opiniones.length > 3 && (
            <Link href={`/maestros/${id}?todas=1${volverId ? `&volver=${volverId}` : ""}`} className="text-sm font-bold text-[#1F5FBF]">Ver las {opiniones.length} opiniones</Link>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-extrabold">Galería de trabajos</h2>
          {galeria.length ? (
            <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1">
              {galeria.map((url) => (
                <a key={url} href={url} target="_blank" rel="noreferrer" className="shrink-0">
                  <img src={url} alt="Trabajo realizado" className="size-32 rounded-xl object-cover" />
                </a>
              ))}
            </div>
          ) : <p className="text-sm text-gris">Este maestro aún no sube fotos de sus trabajos.</p>}
        </section>
      </div>

      <div className="fixed bottom-0 inset-x-0 z-20 bg-white/95 border-t border-linea p-3">
        <div className="max-w-md mx-auto">
          {esMio ? (
            <Link href="/cuenta" className="btn-marino w-full text-base">Editar mi perfil</Link>
          ) : puedeContratar ? (
            <form action={aceptarCotizacion}>
              <input type="hidden" name="quote_id" value={cot.id} />
              <input type="hidden" name="request_id" value={volverId!} />
              <button className="btn-primario w-full text-base">Contratar maestro · {pesos(totales(Number(cot.labor), Number(cot.materials)).total)}</button>
            </form>
          ) : (
            <Link href={volverId ? volver : `/solicitar${esp ? `?esp=${esp.slug}` : ""}`} className="btn-primario w-full text-base">Contactar maestro</Link>
          )}
        </div>
      </div>
    </div>
  );
}
