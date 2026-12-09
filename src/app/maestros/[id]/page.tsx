import { notFound } from "next/navigation";
import { requirePerfil } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";

export default async function Page({ params, searchParams }: PageProps<"/maestros/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase } = await requirePerfil();
  const { data: p } = await supabase.from("pros").select("*, profiles(full_name, city)").eq("id", id).single();
  if (!p) notFound();
  const perfil = p.profiles as { full_name: string; city: string | null };
  const { data: reviews } = await supabase.from("reviews").select("stars, comment, created_at").eq("pro_id", id).order("created_at", { ascending: false }).limit(10);
  const volver = /^\d+$/.test(String(sp.volver ?? "")) ? `/mis-servicios/${sp.volver}` : "/mis-servicios";
  return (
    <div className="flex flex-col flex-1">
      <TopBar back={volver} sub="Perfil del maestro" title={perfil.full_name} />
      <div className="p-4 flex flex-col gap-3">
        <div className="tarjeta p-4 flex flex-col gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            {p.verified && <span className="text-[11px] font-bold text-turquesa-osc bg-turquesa-claro px-2 py-0.5 rounded-full">Verificado</span>}
            <span className="text-sm text-gris">★ {Number(p.rating).toFixed(1)} · {p.jobs_count} trabajos · {perfil.city ?? ""}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {p.specialties.map((s: string) => <span key={s} className="text-xs font-bold text-naranja-osc bg-naranja-claro px-2.5 py-1 rounded-full">{s}</span>)}
          </div>
          {p.bio ? <p className="text-sm">{p.bio}</p> : <p className="text-sm text-gris">Este maestro aún no escribe su descripción.</p>}
        </div>
        <h2 className="font-bold">Opiniones</h2>
        {!reviews?.length && <p className="text-sm text-gris">Todavía no tiene opiniones.</p>}
        {reviews?.map((rv, i) => (
          <div key={i} className="tarjeta p-3 text-sm"><b>{"★".repeat(rv.stars)}</b>{rv.comment && <p className="text-gris mt-1">{rv.comment}</p>}</div>
        ))}
      </div>
    </div>
  );
}
