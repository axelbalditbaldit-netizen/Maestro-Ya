"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function SubirFotos({ userId }: { userId: string }) {
  const [fotos, setFotos] = useState<string[]>([]);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, 4 - fotos.length);
    e.target.value = "";
    if (!files.length) return;
    setSubiendo(true);
    setError("");
    const supabase = createClient();
    const nuevas: string[] = [];
    for (const f of files) {
      if (!f.type.startsWith("image/") || f.size > 8 * 1024 * 1024) {
        setError("Cada foto debe ser una imagen de máximo 8 MB.");
        continue;
      }
      const ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${userId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("fotos").upload(path, f, { contentType: f.type });
      if (error) { setError("No pudimos subir una foto. Intenta de nuevo."); continue; }
      nuevas.push(supabase.storage.from("fotos").getPublicUrl(path).data.publicUrl);
    }
    setFotos((prev) => [...prev, ...nuevas]);
    setSubiendo(false);
  }

  return (
    <div>
      <span className="etiqueta">Fotos del problema (hasta 4)</span>
      <div className="flex flex-wrap gap-2">
        {fotos.map((url) => (
          <div key={url} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="Foto del problema" className="size-24 rounded-xl object-cover" />
            <input type="hidden" name="photos" value={url} />
            <button type="button" aria-label="Quitar foto" onClick={() => setFotos(fotos.filter((u) => u !== url))}
              className="absolute -top-2 -right-2 size-7 rounded-full bg-marino text-white text-sm">×</button>
          </div>
        ))}
        {fotos.length < 4 && (
          <label className="size-24 rounded-xl border-2 border-dashed border-[#C9D3E3] bg-white flex items-center justify-center cursor-pointer text-gris text-xs text-center focus-within:ring-2 focus-within:ring-marino">
            {subiendo ? "Subiendo..." : "+ Agregar foto"}
            <input type="file" accept="image/*" multiple className="sr-only" onChange={onChange} disabled={subiendo} />
          </label>
        )}
      </div>
      {error && <p className="text-sm text-red-700 mt-2">{error}</p>}
    </div>
  );
}
