export function Logo({ claro = false }: { claro?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" fill="#F27A1A" />
        <path d="M8.5 11 12 8l3.5 3v3h-7z" fill="#FFFFFF" />
      </svg>
      <span className={`font-extrabold text-xl ${claro ? "text-white" : "text-marino"}`}>
        Maestro<span className={claro ? "text-[#F7A04F]" : "text-naranja-osc"}>Ya</span>
      </span>
    </span>
  );
}
