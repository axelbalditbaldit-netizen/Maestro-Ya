"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { MapaVivo } from "./MapaVivo";

type Punto = { lat: number; lng: number };

/** El maestro comparte su GPS en vivo con el cliente mientras atiende el servicio. */
export function CompartirUbicacion({ requestId, proId, cliente, centro, auto }: { requestId: number; proId: string; cliente: Punto | null; centro: Punto; auto: boolean }) {
  const [activo, setActivo] = useState(false);
  const [yo, setYo] = useState<Punto | null>(null);
  const [error, setError] = useState("");
  const ultimo = useRef(0);
  const watch = useRef<number | null>(null);

  function iniciar() {
    if (!navigator.geolocation) { setError("Tu navegador no permite compartir ubicación."); return; }
    const supabase = createClient();
    setError("");
    setActivo(true);
    watch.current = navigator.geolocation.watchPosition(
      async ({ coords }) => {
        const p = { lat: coords.latitude, lng: coords.longitude };
        setYo(p);
        const ahora = Date.now();
        if (ahora - ultimo.current < 4000) return; // como máximo cada 4 s
        ultimo.current = ahora;
        await supabase.from("pro_live").upsert({ request_id: requestId, pro_id: proId, lat: p.lat, lng: p.lng, heading: coords.heading, updated_at: new Date().toISOString() });
      },
      () => { setError("Activa el permiso de ubicación para que el cliente te vea."); setActivo(false); },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 20000 },
    );
  }

  function detener() {
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
    setActivo(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (auto) iniciar();
    return () => { if (watch.current !== null) navigator.geolocation.clearWatch(watch.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);

  const destino = cliente ? `https://www.google.com/maps/dir/?api=1&destination=${cliente.lat},${cliente.lng}&travelmode=driving` : null;
  return (
    <div className="tarjeta overflow-hidden">
      <MapaVivo centro={cliente ?? centro} cliente={cliente} maestro={yo} alto={220} />
      <div className="p-3 flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className={`size-2.5 rounded-full ${activo ? "bg-turquesa animate-pulse" : "bg-[#C9D3E3]"}`} aria-hidden="true" />
          <span className="text-sm flex-1">{activo ? "El cliente te está viendo en el mapa" : "Tu ubicación no se está compartiendo"}</span>
          {activo
            ? <button type="button" onClick={detener} className="btn-secundario !min-h-10 text-sm">Pausar</button>
            : <button type="button" onClick={iniciar} className="btn-marino !min-h-10 text-sm">Compartir</button>}
        </div>
        {error && <p className="text-xs text-red-700">{error}</p>}
        {destino && <a href={destino} target="_blank" className="btn-secundario text-sm">Cómo llegar (Google Maps)</a>}
        <p className="text-[11px] text-gris">Mantén esta página abierta mientras vas en camino para que tu ubicación se actualice.</p>
      </div>
    </div>
  );
}
