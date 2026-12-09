import Link from "next/link";
import { ESPECIALIDADES } from "@/lib/constants";
import { getPerfil } from "@/lib/auth";
import { Logo } from "@/components/Logo";

const DESC: Record<string, string> = {
  electricidad: "Instalaciones, iluminación, centros de carga",
  plomeria: "Fugas, tuberías, muebles sanitarios",
  carpinteria: "Muebles, puertas, estructuras de madera",
  tablaroca: "Muros divisorios, plafones, cajillos",
};

export default async function Home() {
  const { perfil } = await getPerfil();
  return (
    <div className="flex flex-col flex-1">
      <section className="bg-marino text-white px-5 pt-7 pb-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <Logo claro />
          {perfil ? (
            <span className="flex items-center gap-1.5 text-[13px] text-[#C9D3E3]">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#C9D3E3" strokeWidth="2" aria-hidden="true"><path d="M12 21s6-5.4 6-10.5a6 6 0 1 0-12 0C6 15.6 12 21 12 21z" /><circle cx="12" cy="10.5" r="2" /></svg>
              {perfil.city ?? "Tampico"}
            </span>
          ) : (
            <span className="flex gap-2">
              <Link href="/entrar" className="text-sm font-bold px-3 py-2">Entrar</Link>
              <Link href="/registro" className="btn-primario !min-h-9 !px-3 text-sm">Crear cuenta</Link>
            </span>
          )}
        </div>
        <h1 className="text-[26px] leading-tight font-extrabold">¿Qué necesitas arreglar hoy?</h1>
        <form action="/solicitar" className="flex items-center gap-2.5 bg-white rounded-xl px-3.5 h-12">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5B6B85" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <label className="sr-only" htmlFor="buscar">Buscar servicio</label>
          <input id="buscar" name="q" placeholder="Ej. fuga en el baño, apagador..." className="flex-1 bg-transparent outline-none text-[15px] text-marino" />
        </form>
      </section>

      <section className="px-5 pt-5 pb-6 flex flex-col gap-3.5 flex-1">
        <h2 className="text-[17px] font-bold">Elige una especialidad</h2>
        <div className="grid grid-cols-2 gap-3">
          {ESPECIALIDADES.map((e) => (
            <Link key={e.slug} href={`/solicitar?esp=${e.slug}`} className="tarjeta p-4 flex flex-col gap-2.5 min-h-28 hover:ring-2 hover:ring-naranja">
              <span className="size-11 rounded-xl bg-naranja-claro text-naranja-osc font-extrabold text-lg flex items-center justify-center" aria-hidden="true">{e.ini}</span>
              <span className="font-bold text-[15px]">{e.name}</span>
              <span className="text-xs text-gris leading-snug">{DESC[e.slug]}</span>
            </Link>
          ))}
        </div>
        <p className="text-xs text-gris">Próximamente: Pintura y Albañilería</p>
        <div className="rounded-2xl bg-turquesa-claro px-4 py-3.5 flex gap-3 items-center">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0B6E68" strokeWidth="2" aria-hidden="true" className="shrink-0"><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z" /><path d="m8.5 12 2.5 2.5 4.5-5" /></svg>
          <p className="text-[13px] leading-snug text-turquesa-osc"><b>Maestros verificados y pago protegido.</b> Tu dinero se libera solo cuando el trabajo queda listo.</p>
        </div>
        {!perfil && (
          <Link href="/registro?tipo=maestro" className="text-center text-sm font-bold text-naranja-osc py-2">¿Eres maestro? Regístrate y recibe trabajos</Link>
        )}
      </section>
    </div>
  );
}
