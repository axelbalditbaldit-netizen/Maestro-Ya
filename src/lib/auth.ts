import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type Perfil = {
  id: string;
  role: "cliente" | "maestro" | "admin";
  full_name: string;
  phone: string | null;
  city: string | null;
  avatar_url?: string | null;
};

/** Lee el perfil del usuario verificado. Si las reglas RLS lo impiden, lo lee con la service role (solo su propia fila). */
export async function leerPerfil(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const { data } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (data) return data as Perfil;
  try {
    const { data: d2 } = await createAdminClient().from("profiles").select("*").eq("id", userId).maybeSingle();
    return (d2 as Perfil) ?? null;
  } catch {
    return null;
  }
}

export async function getPerfil() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { supabase, user: null, perfil: null as Perfil | null };
  const perfil = await leerPerfil(supabase, data.user.id);
  return { supabase, user: data.user, perfil };
}

export async function requirePerfil(role?: Perfil["role"]) {
  const r = await getPerfil();
  if (!r.user || !r.perfil) redirect("/entrar");
  if (role && r.perfil.role !== role && r.perfil.role !== "admin") redirect("/");
  return r as { supabase: typeof r.supabase; user: NonNullable<typeof r.user>; perfil: Perfil };
}
