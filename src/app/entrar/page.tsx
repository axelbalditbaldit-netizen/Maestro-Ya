import Link from "next/link";
import { entrar } from "./actions";
import { Aviso } from "@/components/Aviso";

export default async function Page({ searchParams }: PageProps<"/entrar">) {
  const sp = await searchParams;
  return (
    <div className="max-w-md mx-auto tarjeta p-6 flex flex-col gap-4">
      <h1 className="text-2xl font-extrabold">Inicia sesión</h1>
      <Aviso error={sp.error} ok={sp.ok} />
      <form action={entrar} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={String(sp.next ?? "")} />
        <label><span className="etiqueta">Correo</span><input className="campo" type="email" name="email" required autoComplete="email" /></label>
        <label><span className="etiqueta">Contraseña</span><input className="campo" type="password" name="password" required autoComplete="current-password" /></label>
        <button className="btn-primario">Entrar</button>
      </form>
      <p className="text-sm text-gris">¿No tienes cuenta? <Link className="font-bold text-naranja-osc" href="/registro">Regístrate</Link></p>
    </div>
  );
}
