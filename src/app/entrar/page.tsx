import Link from "next/link";
import { entrar } from "./actions";
import { Aviso } from "@/components/Aviso";
import { TopBar } from "@/components/TopBar";

export default async function Page({ searchParams }: PageProps<"/entrar">) {
  const sp = await searchParams;
  return (
    <div className="flex flex-col flex-1">
      <TopBar back="/" title="Inicia sesión" />
      <div className="p-4 flex flex-col gap-4">
      <Aviso error={sp.error} ok={sp.ok} />
      <form action={entrar} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={String(sp.next ?? "")} />
        <label><span className="etiqueta">Correo</span><input className="campo" type="email" name="email" required autoComplete="email" /></label>
        <label><span className="etiqueta">Contraseña</span><input className="campo" type="password" name="password" required autoComplete="current-password" /></label>
        <button className="btn-primario">Entrar</button>
      </form>
      <p className="text-sm text-gris">¿No tienes cuenta? <Link className="font-bold text-naranja-osc" href="/registro">Regístrate</Link></p>
      </div>
    </div>
  );
}
