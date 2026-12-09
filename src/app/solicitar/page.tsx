import Link from "next/link";
import { requirePerfil } from "@/lib/auth";
import { CIUDADES, CUANDO, ESPECIALIDADES } from "@/lib/constants";
import { Aviso } from "@/components/Aviso";
import { crearSolicitud } from "./actions";
import { SubirFotos } from "@/components/SubirFotos";

export default async function Page({ searchParams }: PageProps<"/solicitar">) {
  const sp = await searchParams;
  const { perfil } = await requirePerfil();
  const esp = ESPECIALIDADES.find((e) => e.slug === sp.esp);

  if (!esp) {
    return (
      <div className="max-w-xl mx-auto flex flex-col gap-4">
        <h1 className="text-2xl font-extrabold">¿Qué servicio necesitas?</h1>
        <div className="grid grid-cols-2 gap-3">
          {ESPECIALIDADES.map((e) => (
            <Link key={e.slug} href={`/solicitar?esp=${e.slug}`} className="tarjeta p-4 font-bold hover:ring-2 hover:ring-naranja">{e.name}</Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto flex flex-col gap-4">
      <div>
        <Link href="/solicitar" className="text-sm text-gris">← Cambiar especialidad</Link>
        <p className="text-sm text-gris mt-2">{esp.name}</p>
        <h1 className="text-2xl font-extrabold">Describe el trabajo</h1>
      </div>
      <Aviso error={sp.error} />
      <form action={crearSolicitud} className="tarjeta p-5 flex flex-col gap-5">
        <input type="hidden" name="esp" value={esp.slug} />
        <fieldset>
          <legend className="etiqueta">¿Qué tipo de trabajo?</legend>
          <div className="flex flex-wrap gap-2">
            {esp.tipos.map((t, i) => (
              <label key={t} className="has-[:checked]:bg-marino has-[:checked]:text-white has-[:checked]:border-marino min-h-11 px-4 rounded-full border border-[#C9D3E3] bg-white text-sm font-semibold flex items-center cursor-pointer">
                <input type="radio" name="work_type" value={t} defaultChecked={i === 0} className="sr-only" />{t}
              </label>
            ))}
          </div>
        </fieldset>
        <label><span className="etiqueta">Cuéntanos qué pasa</span>
          <textarea className="campo" name="description" rows={4} required minLength={10} placeholder="Ej. gotea la llave del lavabo y hay humedad debajo del mueble." />
        </label>
        <SubirFotos userId={perfil.id} />
        <fieldset>
          <legend className="etiqueta">¿Cuándo lo necesitas?</legend>
          <div className="grid grid-cols-3 gap-2">
            {CUANDO.map((c, i) => (
              <label key={c} className="has-[:checked]:bg-marino has-[:checked]:text-white has-[:checked]:border-marino min-h-11 rounded-full border border-[#C9D3E3] bg-white text-sm font-semibold flex items-center justify-center cursor-pointer">
                <input type="radio" name="preferred_when" value={c} defaultChecked={i === 0} className="sr-only" />{c}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid sm:grid-cols-3 gap-3">
          <label className="sm:col-span-2"><span className="etiqueta">Dirección</span><input className="campo" name="address" required placeholder="Calle, número y colonia" autoComplete="street-address" /></label>
          <label><span className="etiqueta">Ciudad</span>
            <select className="campo" name="city" defaultValue={perfil.city ?? "Tampico"}>
              {CIUDADES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>
        <button className="btn-primario">Enviar solicitud a maestros cercanos</button>
      </form>
    </div>
  );
}
