"use client";

import { useState } from "react";
import { MapaVivo } from "./MapaVivo";
import { km } from "@/lib/constants";

type Punto = { lat: number; lng: number };

/** Mapa del cliente: ve al maestro moverse en tiempo real y un tiempo estimado de llegada. */
export function SeguimientoVivo({ requestId, cliente, centro, enCamino }: { requestId: number; cliente: Punto | null; centro: Punto; enCamino: boolean }) {
  const [info, setInfo] = useState<{ dist: number; hace: number } | null>(null);
  return (
    <div className="tarjeta overflow-hidden">
      <MapaVivo centro={cliente ?? centro} cliente={cliente} requestId={requestId} alto={230}
        onMaestro={(p) => setInfo({ dist: cliente ? km(p, cliente) : 0, hace: (Date.now() - new Date(p.updated_at).getTime()) / 60000 })} />
      <div className="px-3 py-2.5 text-[13px] flex items-center gap-2">
        <span className={`size-2.5 rounded-full ${info && info.hace < 2 ? "bg-turquesa animate-pulse" : "bg-[#C9D3E3]"}`} aria-hidden="true" />
        {!info ? <span className="text-gris">El maestro aparecerá en el mapa cuando comparta su ubicación.</span>
          : enCamino && cliente ? <span><b>A {info.dist < 1 ? `${Math.round(info.dist * 1000)} m` : `${info.dist.toFixed(1)} km`}</b> · llega en aprox. <b>{Math.max(1, Math.round((info.dist / 25) * 60))} min</b></span>
          : <span>Ubicación del maestro {info.hace < 2 ? "en vivo" : `de hace ${Math.round(info.hace)} min`}</span>}
      </div>
    </div>
  );
}
