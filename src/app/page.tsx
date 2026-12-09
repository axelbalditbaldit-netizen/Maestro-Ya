/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ESPECIALIDADES } from "@/lib/constants";
import { getPerfil } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { Avatar } from "@/components/Avatar";

const DESC: Record<string, string> = {
  electricidad: "Instalaciones, iluminación, centros de carga",
  plomeria: "Fugas, tuberías, muebles sanitarios",
  carpinteria: "Muebles, puertas, estructuras de madera",
  tablaroca: "Muros divisorios, plafones, cajillos",
};

const Flecha = ({ color = "#12264A" }: { color?: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.6" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
);

export default async function Home() {
  const { perfil } = await getPerfil();
  return (
    <div className="flex flex-col flex-1">
      <section className="relative bg-marino text-white px-5 pt-7 pb-16 overflow-hidden">
        {/* Pin decorativo de fondo */}
        <svg className="absolute -right-6 top-16 opacity-25" width="150" height="190" viewBox="0 0 24 30" aria-hidden="true">
          <path d="M12 29s9-8 9-16a9 9 0 1 0-18 0c0 8 9 16 9 16z" fill="#2B4A7D" /><circle cx="12" cy="12" r="4" fill="#12264A" />
        </svg>
        <div className="relative flex items-center justify-between gap-3">
          <Logo claro />
          {perfil ? (
            <Link href="/cuenta" className="flex items-center gap-3 font-bold text-[17px]" aria-label="Mi perfil">
              {perfil.full_name.split(" ")[0]}
              <Avatar nombre={perfil.full_name} url={perfil.avatar_url} />
            </Link>
          ) : (
            <span className="flex gap-2">
              <Link href="/entrar" className="text-sm font-bold px-3 py-2">Entrar</Link>
              <Link href="/registro" className="btn-primario !min-h-9 !px-3 text-sm">Crear cuenta</Link>
            </span>
          )}
        </div>
        <h1 className="relative mt-5 text-[26px] leading-tight font-extrabold">¿Qué necesitas arreglar <span className="text-naranja">hoy?</span></h1>
        <span className="relative block mt-2 h-1 w-20 rounded-full bg-naranja" aria-hidden="true" />
        <form action="/solicitar" className="relative mt-5 flex items-center gap-2.5 bg-white rounded-full pl-4 pr-1.5 h-14 shadow-lg">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5B6B85" strokeWidth="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <label className="sr-only" htmlFor="buscar">Buscar servicio</label>
          <input id="buscar" name="q" placeholder="Ej. fuga en el baño, apagador..." className="flex-1 min-w-0 bg-transparent outline-none text-[15px] text-marino" />
          <button aria-label="Buscar" className="size-11 rounded-full bg-naranja flex items-center justify-center shrink-0">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
        </form>
        {/* Onda inferior */}
        <svg className="absolute bottom-0 left-0 w-full" height="44" viewBox="0 0 390 44" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 26 C 80 2, 150 44, 230 28 S 350 6, 390 18 L390 44 L0 44 Z" fill="#F5F7FA" />
        </svg>
      </section>

      <section className="px-4 pt-2 pb-5 flex flex-col gap-4 flex-1">
        <div>
          <h2 className="text-[20px] font-extrabold">Elige una especialidad</h2>
          <span className="block mt-1.5 h-1 w-14 rounded-full bg-naranja" aria-hidden="true" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {ESPECIALIDADES.map((e) => (
            <Link key={e.slug} href={`/solicitar?esp=${e.slug}`} className="tarjeta overflow-hidden flex flex-col hover:ring-2 hover:ring-naranja">
              <img src={`/oficios/${e.slug}.webp`} alt="" className="w-full aspect-[3/2] object-contain px-2 pt-2" />
              <div className="px-3.5 pb-3.5 pt-1 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-[17px]">{e.name}</span>
                  <span className="size-9 rounded-full bg-[#EEF1F8] flex items-center justify-center shrink-0" aria-hidden="true"><Flecha /></span>
                </div>
                <span className="text-xs text-gris leading-snug">{DESC[e.slug]}</span>
              </div>
            </Link>
          ))}
        </div>
        <Link href="/garantia" className="rounded-2xl bg-gradient-to-r from-[#EEF1FB] to-[#E3E8F8] px-4 py-4 flex gap-3 items-center">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#12264A" strokeWidth="1.8" aria-hidden="true" className="shrink-0"><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z" /><path d="m8.5 12 2.5 2.5 4.5-5" /></svg>
          <span className="flex-1 text-[13px] leading-snug">
            <b className="text-[15px]">Maestros verificados y <span className="text-naranja-osc">pago protegido</span>.</b><br />
            <span className="text-gris">Tu dinero se libera solo cuando el trabajo queda listo.</span>
          </span>
          <Flecha color="#8C9BB8" />
        </Link>
        {!perfil && (
          <Link href="/registro?tipo=maestro" className="text-center text-sm font-bold text-naranja-osc py-1">¿Eres maestro? Regístrate y recibe trabajos</Link>
        )}
      </section>
    </div>
  );
}
