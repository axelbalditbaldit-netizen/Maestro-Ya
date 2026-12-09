import Link from "next/link";
import { registrar } from "../entrar/actions";
import { Aviso } from "@/components/Aviso";
import { TopBar } from "@/components/TopBar";
import { CIUDADES, ESPECIALIDADES } from "@/lib/constants";

export default async function Page({ searchParams }: PageProps<"/registro">) {
  const sp = await searchParams;
  const maestro = sp.tipo === "maestro";
  return (
    <div className="flex flex-col flex-1">
      <TopBar back="/" title="Crea tu cuenta" />
      <div className="p-4 flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Tipo de cuenta">
        <Link href="/registro" className={maestro ? "btn-secundario" : "btn-marino"}>Necesito un servicio</Link>
        <Link href="/registro?tipo=maestro" className={maestro ? "btn-marino" : "btn-secundario"}>Soy maestro</Link>
      </div>
      <Aviso error={sp.error} />
      <form action={registrar} className="flex flex-col gap-4">
        <input type="hidden" name="role" value={maestro ? "maestro" : "cliente"} />
        <label><span className="etiqueta">Nombre completo</span><input className="campo" name="full_name" required autoComplete="name" /></label>
        <label><span className="etiqueta">Teléfono (WhatsApp)</span><input className="campo" name="phone" type="tel" autoComplete="tel" /></label>
        <label><span className="etiqueta">Ciudad</span>
          <select className="campo" name="city" required defaultValue="">
            <option value="" disabled>Elige tu ciudad</option>
            {CIUDADES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        {maestro && (
          <fieldset>
            <legend className="etiqueta">Tus especialidades</legend>
            <div className="grid grid-cols-2 gap-2">
              {ESPECIALIDADES.map((e) => (
                <label key={e.slug} className="flex items-center gap-2 min-h-11 px-3 rounded-xl border border-[#C9D3E3] bg-white">
                  <input type="checkbox" name="specialties" value={e.name} className="size-4 accent-[#12264A]" />{e.name}
                </label>
              ))}
            </div>
            <p className="text-xs text-gris mt-2">Tu cuenta será revisada por el equipo de MaestroYa antes de recibir solicitudes.</p>
          </fieldset>
        )}
        <label><span className="etiqueta">Correo</span><input className="campo" type="email" name="email" required autoComplete="email" /></label>
        <label><span className="etiqueta">Contraseña (mínimo 8 caracteres)</span><input className="campo" type="password" name="password" required minLength={8} autoComplete="new-password" /></label>
        <button className="btn-primario">Crear cuenta</button>
      </form>
      <p className="text-sm text-gris">¿Ya tienes cuenta? <Link className="font-bold text-naranja-osc" href="/entrar">Inicia sesión</Link></p>
      </div>
    </div>
  );
}
