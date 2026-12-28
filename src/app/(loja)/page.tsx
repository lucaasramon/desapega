import Link from "next/link";
import { Truck, CalendarClock, MapPin } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { store, CATEGORIES } from "@/config/store";
import { ItemCard } from "@/components/item-card";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ c?: string; ordem?: string; vendidos?: string }> }) {
  const sp = await searchParams;
  const showSold = sp.vendidos === "1";
  const where: Prisma.ItemWhereInput = {
    ...(sp.c ? { category: sp.c } : {}),
    ...(showSold ? {} : { status: { not: "sold" } }),
  };
  const orderBy: Prisma.ItemOrderByWithRelationInput[] =
    sp.ordem === "menor" ? [{ price: "asc" }] : sp.ordem === "maior" ? [{ price: "desc" }] : [{ featured: "desc" }, { createdAt: "desc" }];

  const [items, counts] = await Promise.all([
    db.item.findMany({ where, orderBy }),
    db.item.groupBy({ by: ["category"], where: { status: { not: "sold" } }, _count: { _all: true } }),
  ]);
  // Disponíveis primeiro, depois reservados e vendidos
  const rank: Record<string, number> = { available: 0, reserved: 1, sold: 2 };
  items.sort((a, b) => rank[a.status] - rank[b.status]);
  const countBy = Object.fromEntries(counts.map((c) => [c.category, c._count._all]));
  const totalAvailable = counts.reduce((a, c) => a + c._count._all, 0);
  const link = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ c: sp.c, ordem: sp.ordem, vendidos: sp.vendidos, ...patch })) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/?${s}` : "/";
  };

  return (
    <>
      <section className="px-4 pb-4 pt-6">
        <div className="rounded-3xl bg-gradient-to-br from-brand-600 to-brand-800 p-6 text-white sm:p-10">
          <p className="text-sm font-medium text-brand-100">Estou me mudando{store.destination && ` para ${store.destination}`} 🚚</p>
          <h1 className="mt-1 text-2xl font-bold leading-tight sm:text-4xl">Tudo precisa ir! Móveis e objetos com preço de desapego.</h1>
          <div className="mt-5 flex flex-col gap-2 text-sm text-brand-50 sm:flex-row sm:gap-6">
            {store.city && <span className="flex items-center gap-2"><MapPin className="size-4" /> {store.city}</span>}
            {store.deadline && <span className="flex items-center gap-2"><CalendarClock className="size-4" /> Retirada até {store.deadline}</span>}
            <span className="flex items-center gap-2"><Truck className="size-4" /> Pix, crédito, débito ou boleto</span>
          </div>
        </div>
      </section>

      <nav className="no-scrollbar sticky top-14 z-20 flex gap-2 overflow-x-auto bg-stone-50/95 px-4 py-3 backdrop-blur">
        <Chip href={link({ c: undefined })} active={!sp.c}>Tudo <span className="opacity-60">{totalAvailable}</span></Chip>
        {CATEGORIES.filter((c) => countBy[c.id]).map((c) => (
          <Chip key={c.id} href={link({ c: c.id })} active={sp.c === c.id}>
            {c.emoji} {c.label} <span className="opacity-60">{countBy[c.id]}</span>
          </Chip>
        ))}
      </nav>

      <div className="flex items-center justify-between gap-3 px-4 pb-3 text-sm">
        <div className="flex gap-3 text-stone-600">
          <Link href={link({ ordem: undefined })} className={cn(!sp.ordem && "font-semibold text-stone-900")}>Destaques</Link>
          <Link href={link({ ordem: "menor" })} className={cn(sp.ordem === "menor" && "font-semibold text-stone-900")}>Menor preço</Link>
          <Link href={link({ ordem: "maior" })} className={cn(sp.ordem === "maior" && "font-semibold text-stone-900")}>Maior preço</Link>
        </div>
        <Link href={link({ vendidos: showSold ? undefined : "1" })} className="text-xs text-stone-500 underline">
          {showSold ? "Ocultar vendidos" : "Ver vendidos"}
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="px-4 py-20 text-center text-stone-500">Nenhum item por aqui ainda. Volte em breve!</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 px-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((i) => <ItemCard key={i.id} item={i} />)}
        </div>
      )}
    </>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn("shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium ring-1", active ? "bg-stone-900 text-white ring-stone-900" : "bg-white text-stone-700 ring-stone-200")}>
      {children}
    </Link>
  );
}
