"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { Map as LMap, Marker } from "leaflet";
import { createClient } from "@/lib/supabase/client";

type Punto = { lat: number; lng: number };

const pin = (color: string, borde = "#fff", tam = 18) =>
  `<div style="width:${tam}px;height:${tam}px;border-radius:50%;background:${color};border:3px solid ${borde};box-shadow:0 2px 6px rgba(0,0,0,.35)"></div>`;
const casa = `<div style="width:34px;height:34px;border-radius:50%;background:#F27A1A;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center"><svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/></svg></div>`;
const auto = `<div style="width:38px;height:38px;border-radius:50%;background:#12264A;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F7A04F" stroke-width="2.4"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/></svg></div>`;

/**
 * Mapa real (OpenStreetMap).
 * - cliente: dónde es el servicio.
 * - cercanos: maestros cerca (zona aproximada).
 * - maestro: posición del maestro (controlada por el padre), o
 * - requestId: se suscribe en tiempo real a la posición del maestro de ese servicio.
 */
export function MapaVivo({ centro, cliente, cercanos = [], maestro, requestId, alto = 220, onMaestro }: {
  centro: Punto; cliente?: Punto | null; cercanos?: Punto[]; maestro?: Punto | null; requestId?: number; alto?: number;
  onMaestro?: (p: Punto & { updated_at: string }) => void;
}) {
  const div = useRef<HTMLDivElement>(null);
  const mapa = useRef<LMap | null>(null);
  const marcaMaestro = useRef<Marker | null>(null);
  const L = useRef<typeof import("leaflet") | null>(null);
  const [vivo, setVivo] = useState<Punto | null>(null);
  const [listo, setListo] = useState(false);
  const posMaestro = maestro ?? vivo;

  // Crear el mapa una vez
  useEffect(() => {
    let cancelado = false;
    import("leaflet").then((leaflet) => {
      if (cancelado || !div.current || mapa.current) return;
      L.current = leaflet;
      const m = leaflet.map(div.current, { zoomControl: false, attributionControl: true }).setView([centro.lat, centro.lng], 14);
      leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m);
      if (cliente) leaflet.marker([cliente.lat, cliente.lng], { icon: leaflet.divIcon({ html: casa, className: "", iconSize: [34, 34], iconAnchor: [17, 17] }) }).addTo(m);
      cercanos.forEach((p) => leaflet.marker([p.lat, p.lng], { icon: leaflet.divIcon({ html: pin("#12264A"), className: "", iconSize: [18, 18], iconAnchor: [9, 9] }) }).addTo(m));
      if (cercanos.length && cliente) m.fitBounds(leaflet.latLngBounds([[cliente.lat, cliente.lng], ...cercanos.map((p) => [p.lat, p.lng] as [number, number])]).pad(0.25), { maxZoom: 15 });
      mapa.current = m;
      setListo(true);
    });
    return () => { cancelado = true; mapa.current?.remove(); mapa.current = null; marcaMaestro.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Suscripción en tiempo real a la posición del maestro
  useEffect(() => {
    if (!requestId) return;
    const supabase = createClient();
    const usar = (row: { lat: number; lng: number; updated_at: string } | null) => {
      if (!row) return;
      setVivo({ lat: row.lat, lng: row.lng });
      onMaestro?.(row);
    };
    supabase.from("pro_live").select("lat, lng, updated_at").eq("request_id", requestId).maybeSingle().then(({ data }) => usar(data));
    const canal = supabase.channel(`vivo-${requestId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "pro_live", filter: `request_id=eq.${requestId}` },
        (payload) => usar(payload.new as { lat: number; lng: number; updated_at: string }))
      .subscribe();
    return () => { supabase.removeChannel(canal); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId]);

  // Mover el marcador del maestro
  useEffect(() => {
    const m = mapa.current, leaflet = L.current;
    if (!m || !leaflet || !posMaestro) return;
    if (!marcaMaestro.current) {
      marcaMaestro.current = leaflet.marker([posMaestro.lat, posMaestro.lng], { icon: leaflet.divIcon({ html: auto, className: "", iconSize: [38, 38], iconAnchor: [19, 19] }), zIndexOffset: 1000 }).addTo(m);
      const pts: [number, number][] = [[posMaestro.lat, posMaestro.lng]];
      if (cliente) pts.push([cliente.lat, cliente.lng]);
      m.fitBounds(leaflet.latLngBounds(pts).pad(0.3), { maxZoom: 16 });
    } else {
      marcaMaestro.current.setLatLng([posMaestro.lat, posMaestro.lng]);
    }
  }, [posMaestro, cliente, listo]);

  return <div ref={div} style={{ height: alto }} className="w-full z-0 bg-[#DDE6F0]" role="img" aria-label="Mapa con la ubicación del servicio y del maestro" />;
}
