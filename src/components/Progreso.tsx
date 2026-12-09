import { PASOS } from "@/lib/constants";

const NOMBRES: Record<string, string> = {
  asignada: "Maestro asignado", en_camino: "Maestro en camino", en_proceso: "Trabajo en proceso",
  terminada: "Trabajo terminado", pagada: "Confirmado y pagado",
};

export function Progreso({ status }: { status: string }) {
  const actual = PASOS.indexOf(status);
  return (
    <ol className="tarjeta p-5 flex flex-col gap-3">
      {PASOS.map((p, i) => (
        <li key={p} className="flex items-center gap-3">
          <span className={`size-3.5 rounded-full shrink-0 ${i < actual || (i === actual && p === "pagada") ? "bg-turquesa" : i === actual ? "bg-naranja ring-4 ring-naranja-claro" : "border-2 border-[#C9D3E3]"}`} aria-hidden="true" />
          <span className={`text-sm ${i <= actual ? "font-bold" : "text-gris"}`}>{NOMBRES[p]}{i === actual && <span className="sr-only"> (estado actual)</span>}</span>
        </li>
      ))}
    </ol>
  );
}
