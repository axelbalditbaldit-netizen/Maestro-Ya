// Mapa ilustrativo (no es un mapa real): muestra tu ubicación y maestros cercanos.
export function Mapa({ puntos = 3 }: { puntos?: number }) {
  const pos = [[120, 50], [280, 115], [330, 45], [60, 120], [240, 30]].slice(0, Math.min(puntos, 5));
  return (
    <div className="h-[150px] bg-[#DDE6F0] overflow-hidden" aria-hidden="true">
      <svg width="100%" height="150" viewBox="0 0 390 150" preserveAspectRatio="xMidYMid slice">
        <path d="M0 40 H390 M0 105 H390 M70 0 V150 M200 0 V150 M310 0 V150" stroke="#FFFFFF" strokeWidth="10" />
        <path d="M0 140 L390 10" stroke="#FFFFFF" strokeWidth="6" />
        <circle cx="200" cy="75" r="30" fill="#F27A1A" opacity=".18" />
        <circle cx="200" cy="75" r="8" fill="#F27A1A" stroke="#FFFFFF" strokeWidth="3" />
        {pos.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="7" fill="#12264A" />)}
      </svg>
    </div>
  );
}
