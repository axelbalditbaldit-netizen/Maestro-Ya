"use server";

import { redirect } from "next/navigation";
import { requirePerfil } from "@/lib/auth";
import { CIUDADES } from "@/lib/constants";

export async function guardarPerfil(formData: FormData) {
  const { supabase, user } = await requirePerfil();
  const full_name = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const city = String(formData.get("city") ?? "");
  if (!full_name || !CIUDADES.includes(city as (typeof CIUDADES)[number])) redirect(`/cuenta?error=${encodeURIComponent("Revisa tu nombre y ciudad.")}`);
  await supabase.from("profiles").update({ full_name, phone, city }).eq("id", user.id);
  redirect(`/cuenta?ok=${encodeURIComponent("Datos guardados.")}`);
}
