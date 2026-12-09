import Link from "next/link";
import { requirePerfil } from "@/lib/auth";
import { Aviso } from "@/components/Aviso";
import { TopBar } from "@/components/TopBar";
import { CIUDADES, ESPECIALIDADES } from "@/lib/constants";
import { guardarPerfil } from "./actions";
import { SubirAvatar } from "@/components/SubirAvatar";
import { SubirGaleria } from "@/components/SubirGaleria";
import { guardarFicha } from "../maestro/actions";
import { salir } from "../entrar/actions";

export default async function Page({ searchParams }: PageProps<"/cuenta">) {
  const sp = await searchParams;
  const { supabase, perfil } = await requirePerfil();
  const { data: pro } = perfil.role === "maestro"
    ? await supabase.from("pros").select("*").eq("id", perfil.id).single() : { data: null };

  return (
    <div className="flex flex-col flex-1">
      <TopBar title="Mi cuenta" />
      <div className="p-4 flex flex-col gap-4">
      <Aviso error={sp.error} ok={sp.ok} />
      <div className="tarjeta p-5"><SubirAvatar userId={perfil.id} nombre={perfil.full_name} url={perfil.avatar_url ?? null} /></div>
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
          <label><span className="etiqueta">Sobre mí</span><textarea className="campo" name="bio" rows={3} defaultValue={pro.bio ?? ""} placeholder="Trabajos que haces, certificaciones, zonas donde trabajas..." /></label>
          <label><span className="etiqueta">Años de experiencia</span><input className="campo" name="years_exp" type="number" min={0} max={60} inputMode="numeric" defaultValue={pro.years_exp ?? ""} /></label>
          <button className="btn-marino">Guardar ficha</button>
        </form>
      )}
      {pro && <Link href={`/maestros/${perfil.id}?volver=cuenta`} className="btn-secundario w-full">Ver mi perfil público</Link>}
      {pro && <div className="tarjeta p-5"><SubirGaleria userId={perfil.id} inicial={pro.gallery ?? []} /></div>}
        <form action={salir}><button className="btn-secundario w-full">Cerrar sesión</button></form>
      </div>
    </div>
  );
}
