"use server";

import { revalidatePath } from "next/cache";
import { requirePerfil } from "@/lib/auth";

export async function verificarMaestro(formData: FormData) {
  const { supabase } = await requirePerfil("admin");
  await supabase.from("pros").update({ verified: formData.get("verified") === "true" }).eq("id", String(formData.get("pro_id")));
  revalidatePath("/admin");
}

export async function marcarPagoMaestro(formData: FormData) {
  const { supabase } = await requirePerfil("admin");
  await supabase.from("requests").update({ payout_done: true }).eq("id", Number(formData.get("request_id"))).eq("status", "pagada");
  revalidatePath("/admin");
}

export async function cancelarServicio(formData: FormData) {
  const { supabase } = await requirePerfil("admin");
  await supabase.rpc("set_request_status", { p_request_id: Number(formData.get("request_id")), p_status: "cancelada" });
  revalidatePath("/admin");
}
