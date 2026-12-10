"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { guardarFotosTrabajo } from "@/app/maestro/actions";

export const MIN_FOTOS = 5;
const MAX = 12;

export function FotosTrabajo({ requestId, userId, inicial }: { requestId: number; userId: string; inicial: string[] }) {
  const [fotos, setFotos] = useState<string[]>(inicial);
  const [estado, setEstado] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function guardar(lista: string[]) {
    const r = await guardarFotosTrabajo(requestId, lista);
    if (r.ok) { setFotos(lista); setEstado(""); }
    else setEstado(r.error?.includes("save_work_photos") ? "Falta activar esta función en Supabase (fotos-trabajo.sql)." : "No se pudieron guardar las fotos.");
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
      const path = `${userId}/servicio-${requestId}-${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("fotos").upload(path, f, { contentType: f.type });
      if (!error) nuevas.push(supabase.storage.from("fotos").getPublicUrl(path).data.publicUrl);
    }
    if (!nuevas.length) setEstado("No se pudo subir. Usa imágenes de máximo 8 MB.");
    else await guardar([...fotos, ...nuevas]);
    setOcupado(false);
  }

  const faltan = Math.max(0, MIN_FOTOS - fotos.length);
  return (
    <section className="tarjeta p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="font-bold">Fotos del trabajo realizado</h2>
        <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${faltan ? "bg-naranja-claro text-naranja-osc" : "bg-turquesa-claro text-turquesa-osc"}`}>
          {fotos.length} de {MIN_FOTOS}{faltan ? "" : " ✓"}
        </span>
      </div>
      <p className="text-xs text-gris">Sube al menos {MIN_FOTOS} fotos del trabajo terminado. El cliente las verá antes de pagar.</p>
      <div className="grid grid-cols-3 gap-2">
        {fotos.map((url) => (
          <div key={url} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="Trabajo realizado" className="aspect-square w-full rounded-xl object-cover" />
            <button type="button" aria-label="Quitar foto" disabled={ocupado} onClick={() => guardar(fotos.filter((u) => u !== url))}
              className="absolute -top-2 -right-2 size-7 rounded-full bg-marino text-white text-sm">×</button>
          </div>
        ))}
        {fotos.length < MAX && (
          <label className="aspect-square rounded-xl border-2 border-dashed border-[#C9D3E3] bg-white flex items-center justify-center cursor-pointer text-gris text-xs text-center focus-within:ring-2 focus-within:ring-marino">
            {ocupado ? "Subiendo..." : "+ Agregar fotos"}
            <input type="file" accept="image/*" capture="environment" multiple className="sr-only" onChange={onChange} disabled={ocupado} />
          </label>
        )}
      </div>
      {estado && <p className="text-xs text-gris" role="status">{estado}</p>}
    </section>
  );
}
