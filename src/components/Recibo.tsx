import { IVA, pesos, totales } from "@/lib/constants";

function Icono({ d }: { d: React.ReactNode }) {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="#12264A" aria-hidden="true" className="shrink-0 mt-0.5">{d}</svg>
  );
}

export function Recibo(props: {
  folio: number; fecha: string; cliente: string; servicio: string; especialidad: string;
  direccion: string; maestro: string; labor: number; materiales: number; pagado: boolean;
  resumen?: string | null; detalle?: { nombre: string; cantidad: number; precio: number }[];
}) {
  const { subtotal, iva, total } = totales(props.labor, props.materiales);
  const filas = [
    { d: "Mano de obra", c: "1 servicio", m: props.labor },
    ...(props.detalle?.length
      ? props.detalle.map((x) => ({ d: x.nombre, c: String(Number(x.cantidad)), u: Number(x.precio), m: Math.round(Number(x.cantidad) * Number(x.precio) * 100) / 100 }))
      : props.materiales > 0 ? [{ d: "Materiales", c: "1 paquete", m: props.materiales }] : []),
  ] as { d: string; c: string; m: number; u?: number }[];
  const conDetalle = Boolean(props.detalle?.length);
  return (
    <section aria-label="Recibo de servicio" className="tarjeta overflow-hidden">
      <div className="relative bg-marino px-4 pt-4 pb-6 flex items-center gap-3">
        <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" fill="#F27A1A" />
          <path d="M8.5 11 12 8l3.5 3v3h-7z" fill="#FFFFFF" />
        </svg>
        <span className="font-extrabold text-2xl text-white">Maestro<span className="text-[#F7A04F]">Ya</span></span>
        <span className="ml-auto pl-3 border-l border-naranja text-xs text-white/90">Servicios a tu alcance</span>
        <svg className="absolute -bottom-px left-0 w-full h-4" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 10 C 40 4, 70 10, 100 0 L100 10 Z" fill="#F27A1A" />
          <path d="M0 10 C 40 6, 70 12, 100 4 L100 10 Z" fill="#FFFFFF" />
        </svg>
      </div>

      <div className="p-4 flex flex-col gap-3.5 text-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold leading-tight">Recibo de Servicio</h2>
            <div className="h-1 w-20 bg-naranja rounded-full mt-1" />
            <div className="text-xs text-gris mt-1">Folio #{props.folio}{props.pagado ? " · Pagado" : ""}</div>
          </div>
          <div className="rounded-xl bg-fondo px-3 py-2 flex items-center gap-2">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#12264A" strokeWidth="2" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
            <div className="leading-tight"><div className="font-bold text-xs">Fecha:</div><div className="text-xs">{props.fecha}</div></div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-b border-linea pb-3">
          <div className="flex gap-2">
            <Icono d={<><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" /></>} />
            <div className="min-w-0"><div className="font-bold">Cliente:</div><div className="break-words">{props.cliente}</div></div>
          </div>
          <div className="flex gap-2">
            <Icono d={<path d="M21 6.5a5 5 0 0 1-6.6 4.7L6 19.6a2 2 0 0 1-2.8-2.8l8.4-8.4A5 5 0 0 1 17.5 3l-3 3 .9 2.6 2.6.9z" />} />
            <div className="min-w-0"><div className="font-bold">Servicio:</div><div className="break-words">{props.servicio}</div><div className="text-xs text-gris">{props.especialidad} · {props.maestro}</div></div>
          </div>
        </div>

        <div className="flex gap-2">
          <Icono d={<path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12zm0-9a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" />} />
          <div className="min-w-0"><div className="font-bold">Dirección del trabajo:</div><div className="break-words">{props.direccion}</div></div>
        </div>

        {props.resumen && (
          <div className="rounded-xl bg-fondo p-3">
            <div className="font-bold">Trabajo realizado:</div>
            <p className="mt-0.5 leading-snug">{props.resumen}</p>
          </div>
        )}

        <div className="rounded-xl border border-linea overflow-hidden">
          <table className="w-full text-[13px]">
            <thead className="bg-marino text-white">
              <tr>
                <th scope="col" className="text-left font-bold px-2.5 py-2">Descripción</th>
                <th scope="col" className="font-bold px-1.5 py-2">Cantidad</th>
                <th scope="col" className="font-bold px-1.5 py-2 whitespace-nowrap">P. unit.</th>
                <th scope="col" className="text-right font-bold px-2.5 py-2">Importe</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f, i) => (
                <tr key={i} className="border-t border-linea">
                  <td className="px-2.5 py-2.5">{f.d}</td>
                  <td className="px-1.5 py-2.5 text-center">{f.c}</td>
                  <td className="px-1.5 py-2.5 text-center">{pesos(f.u ?? f.m)}</td>
                  <td className="px-2.5 py-2.5 text-right">{pesos(f.m)}</td>
                </tr>
              ))}
              {conDetalle && (
                <tr className="border-t border-linea bg-fondo/60 text-xs text-gris">
                  <td className="px-2.5 py-1.5" colSpan={3}>Total materiales</td>
                  <td className="px-2.5 py-1.5 text-right">{pesos(props.materiales)}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="ml-auto w-full max-w-60 rounded-xl overflow-hidden bg-fondo">
          <div className="flex justify-between px-3 pt-2.5 pb-1"><span className="font-bold">Subtotal:</span><span>{pesos(subtotal)}</span></div>
          {IVA > 0 && <div className="flex justify-between px-3 pb-2.5 border-b border-white"><span className="font-bold">IVA ({Math.round(IVA * 100)}%):</span><span>{pesos(iva)}</span></div>}
          <div className="flex justify-between px-3 py-2.5 bg-marino text-white text-base font-extrabold"><span>Total:</span><span>{pesos(total)}</span></div>
        </div>

        <div className="flex gap-2 items-center rounded-xl bg-turquesa-claro p-2.5 text-xs leading-snug text-turquesa-osc">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0B6E68" strokeWidth="2" aria-hidden="true" className="shrink-0"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
          Pago protegido: el dinero se libera al maestro cuando confirmes el trabajo.
        </div>

        <div className="border-t-2 border-naranja pt-3 text-center">
          <div className="font-extrabold text-base">¡Gracias por confiar en Maestro<span className="text-naranja-osc">Ya</span>!</div>
          <div className="text-xs italic text-gris">Estamos para ayudarte en cada proyecto.</div>
        </div>
      </div>
    </section>
  );
}
