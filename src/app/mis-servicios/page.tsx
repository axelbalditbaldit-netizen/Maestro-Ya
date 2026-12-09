import Link from "next/link";
import { requirePerfil } from "@/lib/auth";
import { Estado } from "@/components/Estado";
import { TopBar } from "@/components/TopBar";

export default async function Page() {
  const { supabase, user } = await requirePerfil();
  const { data: reqs } = await supabase.from("requests")
    .select("id, specialty, work_type, city, status, created_at, quotes!quotes_request_id_fkey(count)")
    .eq("client_id", user.id).order("created_at", { ascending: false });

  return (
    <div className="flex flex-col flex-1">
      <TopBar title="Mis servicios" right={<Link href="/solicitar" className="btn-primario !min-h-10 !px-3 text-sm">Nuevo</Link>} />
      <div className="p-4 flex flex-col gap-3">
      {!reqs?.length && <div className="tarjeta p-5 text-sm text-gris">Aún no has pedido ningún servicio.</div>}
      {reqs?.map((r) => (
        <Link key={r.id} href={`/mis-servicios/${r.id}`} className="tarjeta p-4 flex items-center justify-between gap-3 hover:ring-2 hover:ring-naranja">
          <div>
            <div className="font-bold">{r.work_type}</div>
            <div className="text-sm text-gris">{r.specialty} · {r.city} · {new Date(r.created_at).toLocaleDateString("es-MX")}
              {r.status === "abierta" && ` · ${(r.quotes as unknown as { count: number }[])[0]?.count ?? 0} cotizaciones`}</div>
          </div>
          <Estado status={r.status} />
        </Link>
      ))}
      </div>
    </div>
  );
}
