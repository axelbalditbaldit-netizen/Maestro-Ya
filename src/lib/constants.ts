export const COMISION = 0.12;
/** IVA que se suma al cobro al cliente. 0 = no se cobra IVA. Para cobrarlo, cambia a 0.16. */
export const IVA = 0.16;

export function totales(labor: number, materiales: number) {
  const subtotal = Number(labor) + Number(materiales);
  const iva = Math.round(subtotal * IVA * 100) / 100;
  return { subtotal, iva, total: Math.round((subtotal + iva) * 100) / 100 };
}

export const CIUDADES = ["Tampico", "Madero", "Altamira"] as const;

export const ESPECIALIDADES = [
  { slug: "electricidad", name: "Electricidad", ini: "E", tipos: ["Instalaciones eléctricas", "Reparaciones y mantenimiento", "Iluminación", "Centros de carga"] },
  { slug: "plomeria", name: "Plomería", ini: "P", tipos: ["Reparación de fugas", "Instalación de tuberías", "Mantenimiento", "Muebles sanitarios"] },
  { slug: "carpinteria", name: "Carpintería", ini: "C", tipos: ["Fabricación de muebles", "Reparación e instalación", "Puertas", "Estructuras de madera"] },
  { slug: "tablaroca", name: "Tablaroca", ini: "T", tipos: ["Muros divisorios", "Plafones", "Cajillos", "Reparaciones"] },
] as const;

export const CUANDO = ["Hoy", "Mañana", "Esta semana"] as const;

export const ESTADOS: Record<string, { label: string; tono: string }> = {
  abierta: { label: "Esperando cotizaciones", tono: "bg-amber-100 text-amber-900" },
  asignada: { label: "Maestro asignado", tono: "bg-blue-100 text-blue-900" },
  en_camino: { label: "Maestro en camino", tono: "bg-blue-100 text-blue-900" },
  en_proceso: { label: "Trabajo en proceso", tono: "bg-blue-100 text-blue-900" },
  terminada: { label: "Terminado, falta confirmar", tono: "bg-orange-100 text-orange-900" },
  pagada: { label: "Pagado", tono: "bg-teal-100 text-teal-900" },
  cancelada: { label: "Cancelada", tono: "bg-slate-200 text-slate-700" },
};

export const PASOS = ["asignada", "en_camino", "en_proceso", "terminada", "pagada"];

export function pesos(n: number) {
  return n.toLocaleString("es-MX", { style: "currency", currency: "MXN" });
}

export const CENTROS: Record<string, { lat: number; lng: number }> = {
  Tampico: { lat: 22.2331, lng: -97.8611 },
  Madero: { lat: 22.2766, lng: -97.832 },
  Altamira: { lat: 22.3934, lng: -97.9439 },
};

/** Distancia aproximada en km entre dos puntos. */
export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}
