import Link from "next/link";
import { requirePerfil } from "@/lib/auth";
import { Estado } from "@/components/Estado";

export default async function Page() {
  const { supabase, user } = await requirePerfil();
  const { data: reqs } = await supabase.from("requests")
    .select("id, specialty, work_type, city, status, created_at, quotes!quotes_request_id_fkey(count)")
    .eq("client_id", user.id).order("created_at", { ascending: false });

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Mis servicios</h1>
        <Link href="/solicitar" className="btn-primario">Nuevo servicio</Link>
      </div>
      {!reqs?.length && <div className="tarjeta p-6 text-gris">Aún no has pedido ningún servicio.</div>}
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
  );
}
