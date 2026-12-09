import Link from "next/link";
import { ESPECIALIDADES } from "@/lib/constants";

export default function Home() {
  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-3xl bg-marino text-white p-6 sm:p-10 flex flex-col gap-4">
        <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight max-w-xl">¿Qué necesitas arreglar hoy?</h1>
        <p className="text-[#C9D3E3] max-w-xl">Encuentra maestros verificados de electricidad, plomería, carpintería y tablaroca cerca de ti en Tampico, Madero y Altamira. Compara cotizaciones y paga de forma protegida.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/solicitar" className="btn-primario">Pedir un servicio</Link>
          <Link href="/registro?tipo=maestro" className="btn border border-white/40 text-white hover:bg-white/10">Soy maestro, quiero trabajar</Link>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Elige una especialidad</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {ESPECIALIDADES.map((e) => (
            <Link key={e.slug} href={`/solicitar?esp=${e.slug}`} className="tarjeta p-4 flex flex-col gap-2 hover:ring-2 hover:ring-naranja">
              <span className="size-11 rounded-xl bg-naranja-claro text-naranja-osc font-extrabold text-lg flex items-center justify-center" aria-hidden="true">{e.ini}</span>
              <span className="font-bold">{e.name}</span>
              <span className="text-xs text-gris leading-snug">{e.tipos.join(", ")}</span>
            </Link>
          ))}
        </div>
        <p className="text-sm text-gris">Próximamente: Pintura y Albañilería.</p>
      </section>

      <section className="grid md:grid-cols-3 gap-3">
        {[
          ["1. Describe el trabajo", "Elige el servicio, cuéntanos qué pasa y sube fotos."],
          ["2. Compara y contrata", "Recibe cotizaciones de maestros verificados cercanos y elige la mejor."],
          ["3. Sigue y paga seguro", "Ve el avance del trabajo. El pago se libera cuando confirmas que quedó listo."],
        ].map(([t, d]) => (
          <div key={t} className="tarjeta p-5"><h3 className="font-bold mb-1">{t}</h3><p className="text-sm text-gris">{d}</p></div>
        ))}
      </section>

      <section className="rounded-2xl bg-turquesa-claro text-turquesa-osc p-5 flex gap-3 items-start">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0B6E68" strokeWidth="2" aria-hidden="true" className="shrink-0"><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z" /><path d="m8.5 12 2.5 2.5 4.5-5" /></svg>
        <p className="text-sm"><b>Maestros verificados y pago protegido.</b> Revisamos la identidad y las referencias de cada maestro, y tu dinero se libera solo cuando el trabajo queda listo.</p>
      </section>
    </div>
  );
}
