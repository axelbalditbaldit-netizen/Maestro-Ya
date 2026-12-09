"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { Map as LMap, Marker } from "leaflet";
import { CENTROS } from "@/lib/constants";

const casa = `<div style="width:34px;height:34px;border-radius:50%;background:#F27A1A;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center"><svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/></svg></div>`;

/** Mapa para marcar dónde es el servicio. Guarda lat/lng en campos ocultos. */
export function UbicacionServicio({ ciudad }: { ciudad: string }) {
  const div = useRef<HTMLDivElement>(null);
  const mapa = useRef<LMap | null>(null);
  const marca = useRef<Marker | null>(null);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [estado, setEstado] = useState("");

  useEffect(() => {
    let cancelado = false;
    const c = CENTROS[ciudad] ?? CENTROS.Tampico;
    import("leaflet").then((L) => {
      if (cancelado || !div.current || mapa.current) return;
      const m = L.map(div.current, { zoomControl: false }).setView([c.lat, c.lng], 13);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "&copy; OpenStreetMap" }).addTo(m);
      const mk = L.marker([c.lat, c.lng], { draggable: true, icon: L.divIcon({ html: casa, className: "", iconSize: [34, 34], iconAnchor: [17, 17] }) }).addTo(m);
      mk.on("dragend", () => { const p = mk.getLatLng(); setPos({ lat: p.lat, lng: p.lng }); });
      m.on("click", (e) => { mk.setLatLng(e.latlng); setPos({ lat: e.latlng.lat, lng: e.latlng.lng }); });
      mapa.current = m; marca.current = mk;
    });
    return () => { cancelado = true; mapa.current?.remove(); mapa.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function miUbicacion() {
    if (!navigator.geolocation) { setEstado("Tu navegador no permite ubicación. Toca el mapa para marcarla."); return; }
    setEstado("Buscando tu ubicación...");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const p = { lat: coords.latitude, lng: coords.longitude };
        setPos(p); setEstado("");
        marca.current?.setLatLng([p.lat, p.lng]);
        mapa.current?.setView([p.lat, p.lng], 16);
      },
      () => setEstado("No pudimos obtener tu ubicación. Toca el mapa para marcarla."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div className="tarjeta overflow-hidden">
      <div ref={div} className="h-44 w-full z-0 bg-[#DDE6F0]" role="img" aria-label="Mapa para marcar dónde es el servicio" />
      <div className="p-3 flex items-center gap-2 flex-wrap">
        <button type="button" onClick={miUbicacion} className="btn-secundario !min-h-10 text-sm">Usar mi ubicación</button>
        <span className="text-xs text-gris flex-1">{estado || (pos ? "Ubicación marcada ✓ (puedes mover el pin)" : "O toca el mapa / arrastra el pin")}</span>
      </div>
      {pos && <><input type="hidden" name="lat" value={pos.lat} /><input type="hidden" name="lng" value={pos.lng} /></>}
    </div>
  );
}
