"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { guardarGaleria } from "@/app/maestro/actions";

const MAX = 8;

export function SubirGaleria({ userId, inicial }: { userId: string; inicial: string[] }) {
  const [fotos, setFotos] = useState<string[]>(inicial);
  const [estado, setEstado] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function guardar(lista: string[]) {
    const r = await guardarGaleria(lista);
    if (r.ok) { setFotos(lista); setEstado("Galería guardada."); }
    else setEstado("No se pudo guardar. Pide al administrador que corra perfil-maestro.sql.");
  }

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, MAX - fotos.length);
    e.target.value = "";
    if (!files.length) return;
    setOcupado(true);
    setEstado("Subiendo...");
    const supabase = createClient();
    const nuevas: string[] = [];
    for (const f of files) {
      if (!f.type.startsWith("image/") || f.size > 8 * 1024 * 1024) continue;
      const ext = (f.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${userId}/trabajo-${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("fotos").upload(path, f, { contentType: f.type });
      if (!error) nuevas.push(supabase.storage.from("fotos").getPublicUrl(path).data.publicUrl);
    }
    if (!nuevas.length) setEstado("No se pudo subir. Usa imágenes de máximo 8 MB.");
    else await guardar([...fotos, ...nuevas]);
    setOcupado(false);
  }

  return (
    <div>
      <span className="etiqueta">Galería de trabajos (hasta {MAX} fotos)</span>
      <div className="flex flex-wrap gap-2">
        {fotos.map((url) => (
          <div key={url} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="Trabajo realizado" className="size-24 rounded-xl object-cover" />
            <button type="button" aria-label="Quitar foto" disabled={ocupado} onClick={() => guardar(fotos.filter((u) => u !== url))}
              className="absolute -top-2 -right-2 size-7 rounded-full bg-marino text-white text-sm">×</button>
          </div>
        ))}
        {fotos.length < MAX && (
          <label className="size-24 rounded-xl border-2 border-dashed border-[#C9D3E3] bg-white flex items-center justify-center cursor-pointer text-gris text-xs text-center focus-within:ring-2 focus-within:ring-marino">
            {ocupado ? "Subiendo..." : "+ Agregar foto"}
            <input type="file" accept="image/*" multiple className="sr-only" onChange={onChange} disabled={ocupado} />
          </label>
        )}
      </div>
      {estado && <p className="text-xs text-gris mt-2" role="status">{estado}</p>}
    </div>
  );
}
