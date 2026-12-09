import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Perfil = {
  id: string;
  role: "cliente" | "maestro" | "admin";
  full_name: string;
  phone: string | null;
  city: string | null;
};

export async function getPerfil() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { supabase, user: null, perfil: null as Perfil | null };
  const { data: perfil } = await supabase.from("profiles").select("*").eq("id", data.user.id).single();
  return { supabase, user: data.user, perfil: perfil as Perfil | null };
}

export async function requirePerfil(role?: Perfil["role"]) {
  const r = await getPerfil();
  if (!r.user || !r.perfil) redirect("/entrar");
  if (role && r.perfil.role !== role && r.perfil.role !== "admin") redirect("/");
  return r as { supabase: typeof r.supabase; user: NonNullable<typeof r.user>; perfil: Perfil };
}
