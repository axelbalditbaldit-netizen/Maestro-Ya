import { totales } from "@/lib/constants";
import Link from "next/link";
import { requirePerfil } from "@/lib/auth";
import { Estado } from "@/components/Estado";
import { TopBar } from "@/components/TopBar";

type Req = {
  id: number; specialty: string; work_type: string; city: string; status: string; created_at: string; paid_amount: number | null;
  conteo: { count: number }[];
  cot: { labor: number; materials: number } | null;
  maestro: { profiles: { full_name: string } | null } | null;
  reviews: { stars: number }[] | { stars: number } | null;
};

const fecha = (d: string) => new Date(d).toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Mexico_City" });
const corto = (n?: string) => { const p = (n ?? "").split(" ").filter(Boolean); return p.length > 1 ? `${p[0]} ${p[1][0]}.` : p[0] ?? ""; };
const mxn = (n: number) => `$${n.toLocaleString("es-MX", { maximumFractionDigits: 2 })} MXN`;

function Estrellas({ n }: { n: number }) {
  return (
    <span className="inline-flex align-[-2px]" role="img" aria-label={`${n} de 5 estrellas`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" fill={i <= n ? "#F5B82E" : "none"} stroke={i <= n ? "#F5B82E" : "#9AA6BC"} strokeWidth="1.6">
          <path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z" />
        </svg>
      ))}
    </span>
  );
}

export default async function Page() {
  const { supabase, user } = await requirePerfil();
  const { data } = await supabase.from("requests")
    .select("id, specialty, work_type, city, status, created_at, paid_amount, conteo:quotes!quotes_request_id_fkey(count), cot:quotes!requests_accepted_quote_id_fkey(labor, materials), maestro:pros!requests_pro_id_fkey(profiles(full_name)), reviews(stars)")
    .eq("client_id", user.id).order("created_at", { ascending: false });
  const reqs = (data ?? []) as unknown as Req[];
  const activos = reqs.filter((r) => !["pagada", "cancelada"].includes(r.status));
  const historial = reqs.filter((r) => ["pagada", "cancelada"].includes(r.status));

  return (
    <div className="flex flex-col flex-1">
      <TopBar title="Mis servicios" right={<Link href="/solicitar" className="btn-primario !min-h-10 !px-4 text-sm">Nuevo</Link>} />
      <div className="p-4 flex flex-col gap-3">
        {!reqs.length && <div className="tarjeta p-5 text-sm text-gris">Aún no has pedido ningún servicio.</div>}

        {activos.map((r) => {
          const n = r.conteo?.[0]?.count ?? 0;
          return (
            <Link key={r.id} href={`/mis-servicios/${r.id}`} className="tarjeta p-4 flex items-center justify-between gap-3 hover:ring-2 hover:ring-naranja">
              <div className="min-w-0">
                <div className="font-bold text-[17px] leading-snug">{r.work_type}</div>
                <div className="text-sm text-gris">
                  {r.specialty} · {r.city} · {fecha(r.created_at)}
                  {r.status === "abierta" ? ` · ${n} ${n === 1 ? "cotización" : "cotizaciones"}` : r.maestro?.profiles ? ` · Maestro: ${corto(r.maestro.profiles.full_name)}` : ""}
                </div>
              </div>
              <Estado status={r.status} />
            </Link>
          );
        })}

        {historial.length > 0 && <h2 className="text-[15px] font-bold text-gris mt-3">Historial</h2>}
        {historial.map((r) => {
          const completado = r.status === "pagada";
          const costo = r.paid_amount ?? (r.cot ? totales(Number(r.cot.labor), Number(r.cot.materials)).total : null);
          const rev = Array.isArray(r.reviews) ? r.reviews[0] : r.reviews;
          return (
            <Link key={r.id} href={`/mis-servicios/${r.id}`} className="tarjeta p-4 flex items-center justify-between gap-3 hover:ring-2 hover:ring-naranja">
              <div className="min-w-0 text-[15px] leading-relaxed">
                <div className="font-bold text-[17px] leading-snug">{r.work_type}</div>
                <div>
                  {r.specialty} · {r.city} · {fecha(r.created_at)}
                  {completado && r.maestro?.profiles && ` · Maestro: ${corto(r.maestro.profiles.full_name)}`}
                </div>
                {completado && (
                  <div>
                    {costo != null && <>Costo: {mxn(Number(costo))}</>}
                    {" · "}{rev ? <>Calificado: <Estrellas n={rev.stars} /></> : <span className="text-naranja-osc font-bold">Califica al maestro</span>}
                  </div>
                )}
              </div>
              <span className={`text-sm font-bold px-3 py-1 rounded-full whitespace-nowrap ${completado ? "bg-turquesa-claro text-[#0B6B4A]" : "bg-[#E9ECF1] text-[#3F4A5C]"}`}>
                {completado ? "Completado" : "Cancelado"}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
