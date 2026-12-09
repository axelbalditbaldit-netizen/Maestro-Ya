import Link from "next/link";
import { getPerfil } from "@/lib/auth";
import { Logo } from "./Logo";
import { salir } from "@/app/entrar/actions";

export async function Header() {
  const { perfil } = await getPerfil();
  return (
    <header className="bg-marino text-white">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link href="/" aria-label="MaestroYa, inicio"><Logo claro /></Link>
        <nav className="flex items-center gap-1 sm:gap-3 text-sm font-semibold flex-wrap justify-end">
          {perfil ? (
            <>
              {perfil.role === "maestro" && <Link className="px-2 py-2 hover:text-[#F7A04F]" href="/maestro">Mi panel</Link>}
              {perfil.role !== "maestro" && <Link className="px-2 py-2 hover:text-[#F7A04F]" href="/mis-servicios">Mis servicios</Link>}
              {perfil.role === "admin" && <Link className="px-2 py-2 hover:text-[#F7A04F]" href="/admin">Admin</Link>}
              <Link className="px-2 py-2 hover:text-[#F7A04F]" href="/cuenta">{perfil.full_name.split(" ")[0] || "Mi cuenta"}</Link>
              <form action={salir}><button className="px-2 py-2 text-[#C9D3E3] hover:text-white">Salir</button></form>
            </>
          ) : (
            <>
              <Link className="px-2 py-2 hover:text-[#F7A04F]" href="/entrar">Entrar</Link>
              <Link className="btn-primario !min-h-9 !px-3 text-sm" href="/registro">Crear cuenta</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
