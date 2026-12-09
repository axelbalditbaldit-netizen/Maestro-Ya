import { TopBar } from "@/components/TopBar";

export default function Page() {
  const puntos = [
    ["Maestros verificados", "Revisamos la identidad y las referencias de cada maestro antes de que reciba solicitudes."],
    ["Precio claro", "Recibes cotizaciones con mano de obra y material por separado, antes de contratar."],
    ["Pago protegido", "Pagas en la app y el dinero se libera al maestro solo cuando confirmas que el trabajo quedó listo."],
    ["Calificaciones reales", "Después de cada servicio calificas al maestro, y esas opiniones las ven los demás clientes."],
  ];
  return (
    <div className="flex flex-col flex-1">
      <TopBar back="/" title="Tu garantía MaestroYa" />
      <div className="p-4 flex flex-col gap-3">
        {puntos.map(([t, d]) => <div key={t} className="tarjeta p-4"><h2 className="font-bold">{t}</h2><p className="text-sm text-gris mt-1">{d}</p></div>)}
      </div>
    </div>
  );
}
