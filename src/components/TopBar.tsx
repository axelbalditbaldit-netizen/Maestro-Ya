import Link from "next/link";

export function TopBar({ back, sub, title, right }: { back?: string; sub?: string; title: string; right?: React.ReactNode }) {
  return (
    <div className="sticky top-0 z-10 flex items-center gap-2 px-3 pt-4 pb-3 bg-white border-b border-linea">
      {back ? (
        <Link href={back} aria-label="Regresar" className="size-11 flex items-center justify-center rounded-full hover:bg-fondo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#12264A" strokeWidth="2" aria-hidden="true"><path d="M15 5 8 12l7 7" /></svg>
        </Link>
      ) : <span className="w-2" />}
      <div className="flex-1 min-w-0">
        {sub && <div className="text-xs text-gris truncate">{sub}</div>}
        <h1 className="text-[19px] font-extrabold leading-tight truncate">{title}</h1>
      </div>
      {right}
    </div>
  );
}
