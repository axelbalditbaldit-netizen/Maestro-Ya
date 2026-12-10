import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getPerfil } from "@/lib/auth";
import { BottomNav } from "@/components/BottomNav";
import { Shell } from "@/components/Shell";
import { RegistrarSW } from "@/components/RegistrarSW";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "MaestroYa · Expertos verificados para tu hogar",
  description: "Conecta con electricistas, plomeros, carpinteros y tablaroqueros verificados en Tampico, Madero y Altamira.",
  appleWebApp: { capable: true, title: "MaestroYa", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#12264A" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { perfil } = await getPerfil();
  return (
    <html lang="es" className={`${jakarta.variable} antialiased`}>
      <body className="font-sans bg-[#E9EDF3]">
        <Shell>
          <main className="flex-1 flex flex-col">{children}</main>
          <BottomNav role={perfil?.role ?? null} />
        </Shell>
        <RegistrarSW />
      </body>
    </html>
  );
}
