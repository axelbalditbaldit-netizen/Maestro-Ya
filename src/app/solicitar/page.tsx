import Link from "next/link";
import { redirect } from "next/navigation";
import { requirePerfil } from "@/lib/auth";
import { CIUDADES, CUANDO, ESPECIALIDADES } from "@/lib/constants";
import { Aviso } from "@/components/Aviso";
import { TopBar } from "@/components/TopBar";
import { SubirFotos } from "@/components/SubirFotos";
import { UbicacionServicio } from "@/components/UbicacionServicio";
import { crearSolicitud } from "./actions";

const PALABRAS: [string, string[]][] = [
  ["plomeria", ["fuga", "agua", "llave", "tubo", "tuber", "baño", "wc", "inodoro", "tinaco", "lavabo", "regadera", "drenaje"]],
  ["electricidad", ["luz", "apagador", "contacto", "foco", "cable", "eléctr", "electr", "breaker", "pastilla", "lámpara", "lampara"]],
  ["carpinteria", ["puerta", "mueble", "madera", "closet", "cajón", "cajon", "mesa", "silla", "ropero"]],
  ["tablaroca", ["tablaroca", "plafón", "plafon", "muro", "pared", "cajillo", "techo falso"]],
];

const chip = "has-[:checked]:bg-marino has-[:checked]:text-white has-[:checked]:border-marino min-h-11 rounded-full border border-[#C9D3E3] bg-white text-[13px] font-semibold flex items-center cursor-pointer focus-within:ring-2 focus-within:ring-naranja";

export default async function Page({ searchParams }: PageProps<"/solicitar">) {
  const sp = await searchParams;
  const { perfil } = await requirePerfil();
  const q = String(sp.q ?? "").trim();
  if (!sp.esp && q) {
    const t = q.toLowerCase();
    const hit = PALABRAS.find(([, ws]) => ws.some((w) => t.includes(w)));
    if (hit) redirect(`/solicitar?esp=${hit[0]}&q=${encodeURIComponent(q)}`);
  }
  const esp = ESPECIALIDADES.find((e) => e.slug === sp.esp);

  if (!esp) {
    return (
      <>
        <TopBar back="/" title="¿Qué servicio necesitas?" />
        <div className="p-5 grid grid-cols-2 gap-3">
          {ESPECIALIDADES.map((e) => (
            <Link key={e.slug} href={`/solicitar?esp=${e.slug}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className="tarjeta p-4 flex flex-col gap-2 hover:ring-2 hover:ring-naranja">
              <span className="size-11 rounded-xl bg-naranja-claro text-naranja-osc font-extrabold text-lg flex items-center justify-center" aria-hidden="true">{e.ini}</span>
              <span className="font-bold">{e.name}</span>
            </Link>
          ))}
        </div>
      </>
    );
  }

  return (
    <form action={crearSolicitud} className="flex flex-col flex-1">
      <TopBar back="/" sub={`${esp.name} · Paso 1 de 2`} title="Describe el trabajo" />
      <div className="px-5 py-4 flex flex-col gap-4 flex-1">
        <Aviso error={sp.error} />
        <input type="hidden" name="esp" value={esp.slug} />
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-bold mb-2">¿Qué tipo de trabajo?</legend>
          <div className="flex flex-wrap gap-2">
            {esp.tipos.map((t, i) => (
              <label key={t} className={`${chip} px-3.5`}>
                <input type="radio" name="work_type" value={t} defaultChecked={i === 0} className="sr-only" />{t}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex flex-col gap-2">
          <span className="text-sm font-bold">Cuéntanos qué pasa</span>
          <textarea className="campo !text-sm resize-none" name="description" rows={3} required minLength={10} defaultValue={q}
            placeholder="Ej. gotea la llave del lavabo y hay humedad debajo del mueble." />
        </label>
        <SubirFotos userId={perfil.id} />
        <fieldset>
          <legend className="text-sm font-bold mb-2">¿Cuándo lo necesitas?</legend>
          <div className="grid grid-cols-3 gap-2">
            {CUANDO.map((c, i) => (
              <label key={c} className={`${chip} justify-center`}>
                <input type="radio" name="preferred_when" value={c} defaultChecked={i === 0} className="sr-only" />{c}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold">¿Dónde es el servicio?</span>
          <UbicacionServicio ciudad={perfil.city ?? "Tampico"} />
        </div>
        <div className="tarjeta p-3 flex flex-col gap-2">
          <label className="flex items-center gap-2.5">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C85A00" strokeWidth="2" aria-hidden="true" className="shrink-0"><path d="M12 21s6-5.4 6-10.5a6 6 0 1 0-12 0C6 15.6 12 21 12 21z" /><circle cx="12" cy="10.5" r="2" /></svg>
            <span className="sr-only">Dirección</span>
            <input className="flex-1 min-w-0 text-[13px] outline-none bg-transparent py-2" name="address" required placeholder="Calle, número y colonia" autoComplete="street-address" />
          </label>
          <label className="flex items-center gap-2 border-t border-linea pt-2">
            <span className="text-[13px] text-gris">Ciudad</span>
            <select className="flex-1 text-[13px] font-bold text-naranja-osc bg-transparent outline-none min-h-9" name="city" defaultValue={perfil.city ?? "Tampico"}>
              {CIUDADES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>
      </div>
      <div className="sticky bottom-0 px-5 pt-3 pb-5 bg-white border-t border-linea">
        <button className="btn-primario w-full !min-h-13 text-base">Ver maestros cercanos</button>
      </div>
    </form>
  );
}
