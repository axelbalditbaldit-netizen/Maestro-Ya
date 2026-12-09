"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONOS: Record<string, React.ReactNode> = {
  casa: <path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z" />,
  lista: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h4" /></>,
  persona: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></>,
  agenda: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
  admin: <><path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z" /><path d="m8.5 12 2.5 2.5 4.5-5" /></>,
};

export function BottomNav({ role }: { role: string | null }) {
  const path = usePathname();
  if (["/entrar", "/registro", "/solicitar", "/maestro/trabajo", "/maestros/"].some((p) => path.startsWith(p)) || /^\/mis-servicios\/\d+/.test(path)) return null;
  const items: [string, string, string][] =
    role === "maestro"
      ? [["/maestro", "Solicitudes", "casa"], ["/maestro#trabajos", "Mis trabajos", "agenda"], ["/cuenta", "Perfil", "persona"]]
      : [["/", "Inicio", "casa"], ["/mis-servicios", "Mis servicios", "lista"], ...(role === "admin" ? [["/admin", "Admin", "admin"] as [string, string, string]] : []), [role ? "/cuenta" : "/entrar", role ? "Perfil" : "Entrar", "persona"]];
  const activo = (href: string) => {
    const h = href.split("#")[0];
    return h === "/" ? path === "/" : path.startsWith(h) && !href.includes("#");
  };
  return (
    <div className="sticky bottom-0 z-10 px-3 pb-3 pt-1 bg-gradient-to-t from-fondo via-fondo/90 to-transparent">
      <nav aria-label="Navegación principal" className="flex justify-around bg-white rounded-2xl shadow-[0_4px_20px_rgba(18,38,74,.12)] pt-2.5 pb-1.5">
        {items.map(([href, label, icono]) => {
          const on = activo(href);
          return (
            <Link key={href} href={href} aria-current={on ? "page" : undefined}
              className={`flex flex-col items-center gap-1 min-w-16 text-[12px] ${on ? "font-bold text-naranja-osc" : "text-marino"}`}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill={on && icono === "casa" ? "#F27A1A" : "none"} stroke={on ? "#F27A1A" : "#12264A"} strokeWidth="1.9" aria-hidden="true">{ICONOS[icono]}</svg>
              {label}
              <span className={`h-[3px] w-12 rounded-full ${on ? "bg-naranja" : "bg-transparent"}`} aria-hidden="true" />
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
