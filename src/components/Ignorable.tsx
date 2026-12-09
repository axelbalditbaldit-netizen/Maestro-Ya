"use client";

import { useEffect, useState } from "react";

/** Tarjeta de solicitud con botón "Ignorar" (se oculta en este dispositivo). */
export function Ignorable({ id, children, form }: { id: number; children: React.ReactNode; form: React.ReactNode }) {
  const clave = `ignorar-${id}`;
  const [oculto, setOculto] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (localStorage.getItem(clave) === "1") setOculto(true); }, [clave]);
  const [abierto, setAbierto] = useState(false);
  if (oculto) return null;
  return (
    <div className="tarjeta p-3.5 flex flex-col gap-2">
      {children}
      {abierto ? form : (
        <div className="flex gap-2">
          <button type="button" onClick={() => setAbierto(true)} className="btn-primario flex-1 text-sm">Enviar cotización</button>
          <button type="button" onClick={() => { localStorage.setItem(clave, "1"); setOculto(true); }} className="btn-secundario text-sm">Ignorar</button>
        </div>
      )}
    </div>
  );
}
