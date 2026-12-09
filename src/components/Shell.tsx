"use client";

import { usePathname } from "next/navigation";

export function Shell({ children }: { children: React.ReactNode }) {
  const ancho = usePathname().startsWith("/admin") ? "max-w-5xl" : "max-w-[480px]";
  return <div className={`${ancho} w-full mx-auto min-h-dvh bg-fondo flex flex-col shadow-[0_0_40px_rgba(18,38,74,.08)]`}>{children}</div>;
}
