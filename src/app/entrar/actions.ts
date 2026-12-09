"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CIUDADES, ESPECIALIDADES } from "@/lib/constants";

const q = (s: string) => encodeURIComponent(s);

export async function entrar(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const msg = error.code === "email_not_confirmed"
      ? "Primero confirma tu correo: abre el enlace que te enviamos (revisa también Spam)."
      : error.code === "invalid_credentials" ? "Correo o contraseña incorrectos." : "No pudimos iniciar sesión: " + error.message;
    redirect(`/entrar?error=${q(msg)}`);
  }
  if (next.startsWith("/") && !next.startsWith("//")) redirect(next);
  const { data: perfil } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  redirect(perfil?.role === "maestro" ? "/maestro" : perfil?.role === "admin" ? "/admin" : "/");
}

export async function registrar(formData: FormData) {
  const role = formData.get("role") === "maestro" ? "maestro" : "cliente";
  const full_name = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const city = String(formData.get("city") ?? "");
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const specialties = formData.getAll("specialties").map(String)
    .filter((s) => ESPECIALIDADES.some((e) => e.name === s));
  const volver = `/registro?tipo=${role}&error=`;

  if (!full_name || !email) redirect(volver + q("Escribe tu nombre y correo."));
  if (password.length < 8) redirect(volver + q("La contraseña debe tener al menos 8 caracteres."));
  if (!CIUDADES.includes(city as (typeof CIUDADES)[number])) redirect(volver + q("Elige tu ciudad."));
  if (role === "maestro" && specialties.length === 0) redirect(volver + q("Elige al menos una especialidad."));

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { role, full_name, phone, city, specialties } },
  });
  if (error) redirect(volver + q(error.message.includes("registered") ? "Ese correo ya tiene cuenta." : "No pudimos crear la cuenta: " + error.message));
  if (!data.session) redirect(`/entrar?ok=${q("Te enviamos un correo para confirmar tu cuenta. Después inicia sesión.")}`);
  redirect(role === "maestro" ? "/maestro" : "/");
}

export async function salir() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
