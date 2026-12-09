import { requirePerfil } from "@/lib/auth";
import { Aviso } from "@/components/Aviso";
import { CIUDADES, ESPECIALIDADES } from "@/lib/constants";
import { guardarPerfil } from "./actions";
import { guardarFicha } from "../maestro/actions";

export default async function Page({ searchParams }: PageProps<"/cuenta">) {
  const sp = await searchParams;
  const { supabase, perfil } = await requirePerfil();
  const { data: pro } = perfil.role === "maestro"
    ? await supabase.from("pros").select("*").eq("id", perfil.id).single() : { data: null };

  return (
    <div className="max-w-md mx-auto flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold">Mi cuenta</h1>
      <Aviso error={sp.error} ok={sp.ok} />
      <form action={guardarPerfil} className="tarjeta p-5 flex flex-col gap-4">
        <label><span className="etiqueta">Nombre completo</span><input className="campo" name="full_name" defaultValue={perfil.full_name} required /></label>
        <label><span className="etiqueta">Teléfono (WhatsApp)</span><input className="campo" name="phone" type="tel" defaultValue={perfil.phone ?? ""} /></label>
        <label><span className="etiqueta">Ciudad</span>
          <select className="campo" name="city" defaultValue={perfil.city ?? ""}>{CIUDADES.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <button className="btn-marino">Guardar</button>
      </form>
      {pro && (
        <form action={guardarFicha} className="tarjeta p-5 flex flex-col gap-4">
          <h2 className="font-bold">Mi ficha de maestro {pro.verified ? "· Verificado" : "· En revisión"}</h2>
          <fieldset>
            <legend className="etiqueta">Especialidades</legend>
            <div className="grid grid-cols-2 gap-2">
              {ESPECIALIDADES.map((e) => (
                <label key={e.slug} className="flex items-center gap-2 min-h-11 px-3 rounded-xl border border-[#C9D3E3]">
                  <input type="checkbox" name="specialties" value={e.name} defaultChecked={pro.specialties.includes(e.name)} className="size-4 accent-[#12264A]" />{e.name}
                </label>
              ))}
            </div>
          </fieldset>
          <label><span className="etiqueta">Sobre mí</span><textarea className="campo" name="bio" rows={3} defaultValue={pro.bio ?? ""} placeholder="Años de experiencia, trabajos que haces, zonas donde trabajas..." /></label>
          <button className="btn-marino">Guardar ficha</button>
        </form>
      )}
    </div>
  );
}
