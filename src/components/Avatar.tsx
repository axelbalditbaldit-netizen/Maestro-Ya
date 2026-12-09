/* eslint-disable @next/next/no-img-element */
export function Avatar({ nombre, url, tam = 52 }: { nombre: string; url?: string | null; tam?: number }) {
  const ini = nombre.split(" ").filter(Boolean).map((s) => s[0]).slice(0, 2).join("").toUpperCase() || "?";
  return url ? (
    <img src={url} alt="" width={tam} height={tam} className="rounded-full object-cover border-[3px] border-white shadow-md shrink-0" style={{ width: tam, height: tam }} />
  ) : (
    <span aria-hidden="true" className="rounded-full bg-naranja text-marino font-extrabold flex items-center justify-center border-[3px] border-white shadow-md shrink-0" style={{ width: tam, height: tam, fontSize: tam * 0.36 }}>{ini}</span>
  );
}
