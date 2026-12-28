import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-5xl">📦</p>
      <h1 className="text-xl font-bold">Não encontrei essa página</h1>
      <p className="text-stone-500">Talvez esse item já tenha sido vendido.</p>
      <Link href="/" className="rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white">Ver itens à venda</Link>
    </div>
  );
}
