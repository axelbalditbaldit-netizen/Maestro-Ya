"use client";

import { useEffect } from "react";
import { guardarZona } from "@/app/maestro/actions";

/** Al abrir el panel, actualiza la zona aproximada del maestro (si da permiso de ubicación). */
export function ZonaMaestro({ activo }: { activo: boolean }) {
  useEffect(() => {
    if (!activo || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(({ coords }) => { guardarZona(coords.latitude, coords.longitude); }, () => {}, { timeout: 10000 });
  }, [activo]);
  return null;
}
