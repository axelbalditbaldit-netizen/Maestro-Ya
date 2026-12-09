import { ESTADOS } from "@/lib/constants";

export function Estado({ status }: { status: string }) {
  const e = ESTADOS[status] ?? { label: status, tono: "bg-slate-200 text-slate-700" };
  return <span className={`text-xs font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${e.tono}`}>{e.label}</span>;
}
