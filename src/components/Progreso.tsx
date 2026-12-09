const PASOS: { key: string; label: string; hecho: string[] }[] = [
  { key: "asignada", label: "Solicitud aceptada", hecho: ["asignada", "en_camino", "en_proceso", "terminada", "pagada"] },
  { key: "en_camino", label: "Maestro en camino", hecho: ["en_camino", "en_proceso", "terminada", "pagada"] },
  { key: "en_proceso", label: "Trabajo en proceso", hecho: ["en_proceso", "terminada", "pagada"] },
  { key: "terminada", label: "Calificar y pagar", hecho: ["terminada", "pagada"] },
];

export function Progreso({ status }: { status: string }) {
  return (
    <ol className="tarjeta p-4 flex flex-col">
      {PASOS.map((p, i) => {
        const alcanzado = p.hecho.includes(status);
        const siguienteAlcanzado = PASOS[i + 1]?.hecho.includes(status);
        const actual = alcanzado && !siguienteAlcanzado && status !== "pagada";
        const listo = alcanzado && !actual;
        return (
          <li key={p.key} className="flex gap-3 items-start min-h-[46px]">
            <span className={`size-3.5 rounded-full mt-[3px] shrink-0 ${listo ? "bg-[#0E7C75]" : actual ? "bg-naranja ring-4 ring-[#FFE2C7]" : "border-2 border-[#C9D3E3]"}`} aria-hidden="true" />
            <div>
              <div className="text-sm font-bold">{p.label}{actual && <span className="sr-only"> (paso actual)</span>}</div>
              <div className="text-xs text-gris">{listo ? "Listo" : actual ? "Ahora" : "Pendiente"}</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
