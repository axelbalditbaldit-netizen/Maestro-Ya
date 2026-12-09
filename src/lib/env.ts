// Limpia espacios, saltos de línea o caracteres extraños que se cuelan al copiar y pegar las claves.
const limpiar = (v: string | undefined) => (v ?? "").replace(/[^\x21-\x7E]/g, "");

export const SUPABASE_URL = limpiar(process.env.NEXT_PUBLIC_SUPABASE_URL).replace(/[./]+$/, "");
export const SUPABASE_ANON_KEY = limpiar(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const serviceRoleKey = () => limpiar(process.env.SUPABASE_SERVICE_ROLE_KEY);
