"use client";

import { useState } from "react";
import { guardarNota, type Material } from "@/app/maestro/actions";

const mxn = (n: number) => n.toLocaleString("es-MX", { style: "currency", currency: "MXN" });
type Fila = { nombre: string; cantidad: string; precio: string };

export function NotaTrabajo({ requestId, materialesCotizados, resumenInicial, itemsIniciales }: {
  requestId: number; materialesCotizados: number; resumenInicial: string; itemsIniciales: Material[];
}) {
  const [resumen, setResumen] = useState(resumenInicial);
  const [filas, setFilas] = useState<Fila[]>(
    itemsIniciales.length ? itemsIniciales.map((m) => ({ nombre: m.nombre, cantidad: String(m.cantidad), precio: String(m.precio) }))
      : materialesCotizados > 0 ? [{ nombre: "", cantidad: "1", precio: "" }] : [],
  );
  const [estado, setEstado] = useState<{ ok: boolean; msg: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const suma = filas.reduce((s, f) => s + Math.round((Number(f.cantidad) || 0) * (Number(f.precio) || 0) * 100) / 100, 0);
  const cuadra = Math.abs(suma - materialesCotizados) <= 0.01;
  const cambiar = (i: number, k: keyof Fila, v: string) => setFilas(filas.map((f, j) => (j === i ? { ...f, [k]: v } : f)));

  async function guardar() {
    setOcupado(true);
    const r = await guardarNota(requestId, resumen, filas.map((f) => ({ nombre: f.nombre, cantidad: Number(f.cantidad), precio: Number(f.precio) })));
    setEstado(r.ok ? { ok: true, msg: "Nota guardada." } : { ok: false, msg: r.error ?? "No se pudo guardar." });
    setOcupado(false);
  }

  return (
    <section className="tarjeta p-5 flex flex-col gap-3">
      <h2 className="font-bold">Nota del trabajo</h2>
      <label>
        <span className="etiqueta">Descripción corta del trabajo realizado</span>
        <textarea className="campo !text-sm" rows={3} maxLength={400} value={resumen} onChange={(e) => setResumen(e.target.value)}
          placeholder="Ej. Cambié la llave mezcladora del lavabo y reemplacé las mangueras de alimentación." />
      </label>

      {materialesCotizados > 0 ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <span className="etiqueta !mb-0">Materiales usados</span>
            <span className={`text-xs font-bold ${cuadra ? "text-turquesa-osc" : "text-naranja-osc"}`}>{mxn(suma)} de {mxn(materialesCotizados)}{cuadra ? " ✓" : ""}</span>
          </div>
          {filas.map((f, i) => (
            <div key={i} className="grid grid-cols-[1fr_56px_80px_32px] gap-1.5 items-center">
              <input className="campo !px-2 !text-sm" aria-label="Material" placeholder="Material" value={f.nombre} onChange={(e) => cambiar(i, "nombre", e.target.value)} />
              <input className="campo !px-2 !text-sm" aria-label="Cantidad" inputMode="decimal" type="number" min="0" step="any" placeholder="Cant." value={f.cantidad} onChange={(e) => cambiar(i, "cantidad", e.target.value)} />
              <input className="campo !px-2 !text-sm" aria-label="Precio unitario" inputMode="decimal" type="number" min="0" step="any" placeholder="$ c/u" value={f.precio} onChange={(e) => cambiar(i, "precio", e.target.value)} />
              <button type="button" aria-label="Quitar material" onClick={() => setFilas(filas.filter((_, j) => j !== i))} className="size-8 rounded-full text-gris hover:bg-fondo">×</button>
            </div>
          ))}
          {filas.length < 30 && (
            <button type="button" onClick={() => setFilas([...filas, { nombre: "", cantidad: "1", precio: "" }])} className="self-start text-sm font-bold text-[#1F5FBF] min-h-11">+ Agregar material</button>
          )}
          {!cuadra && <p className="text-xs text-gris">La suma debe ser igual a los {mxn(materialesCotizados)} de material que cotizaste.</p>}
        </div>
      ) : <p className="text-xs text-gris">No cotizaste material, así que solo falta la descripción.</p>}

      <button type="button" onClick={guardar} disabled={ocupado || resumen.trim().length < 10 || (materialesCotizados > 0 && (!cuadra || !filas.length))} className="btn-marino">
        {ocupado ? "Guardando..." : "Guardar nota"}
      </button>
      {estado && <p className={`text-xs ${estado.ok ? "text-turquesa-osc" : "text-red-700"}`} role="status">{estado.msg}</p>}
    </section>
  );
}
