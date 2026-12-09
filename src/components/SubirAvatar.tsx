"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { guardarAvatar } from "@/app/cuenta/actions";
import { Avatar } from "./Avatar";

export function SubirAvatar({ userId, nombre, url }: { userId: string; nombre: string; url: string | null }) {
  const [actual, setActual] = useState(url);
  const [estado, setEstado] = useState("");

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/") || f.size > 5 * 1024 * 1024) { setEstado("Elige una imagen de máximo 5 MB."); return; }
    setEstado("Subiendo...");
    const supabase = createClient();
    const ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${userId}/avatar-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("fotos").upload(path, f, { contentType: f.type });
    if (error) { setEstado("No se pudo subir la foto."); return; }
    const publica = supabase.storage.from("fotos").getPublicUrl(path).data.publicUrl;
    const r = await guardarAvatar(publica);
    if (!r.ok) { setEstado("No se pudo guardar la foto."); return; }
    setActual(publica);
    setEstado("¡Foto actualizada!");
  }

  return (
    <div className="flex items-center gap-4">
      <Avatar nombre={nombre} url={actual} tam={72} />
      <div className="flex flex-col gap-1">
        <label className="btn-secundario !min-h-10 text-sm cursor-pointer focus-within:ring-2 focus-within:ring-naranja">
          {actual ? "Cambiar foto" : "Subir foto de perfil"}
          <input type="file" accept="image/*" className="sr-only" onChange={onChange} />
        </label>
        {estado && <span className="text-xs text-gris" role="status">{estado}</span>}
      </div>
    </div>
  );
}
