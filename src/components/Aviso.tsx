export function Aviso({ error, ok }: { error?: string | string[]; ok?: string | string[] }) {
  if (error) return <p role="alert" className="rounded-xl bg-red-50 text-red-800 text-sm px-4 py-3">{String(error)}</p>;
  if (ok) return <p role="status" className="rounded-xl bg-turquesa-claro text-turquesa-osc text-sm px-4 py-3">{String(ok)}</p>;
  return null;
}
