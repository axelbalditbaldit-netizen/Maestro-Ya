import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, serviceRoleKey } from "@/lib/env";

// Cliente con la service role key: SOLO en el servidor. Salta las reglas RLS.
export function createAdminClient() {
  const key = serviceRoleKey();
  if (!key) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY");
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false } });
}
