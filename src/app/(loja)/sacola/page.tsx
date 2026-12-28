"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/components/cart";
import { buttonClass } from "@/components/ui";
import { brl } from "@/lib/utils";
import { checkAvailability } from "@/app/actions/orders";

export default function SacolaPage() {
  const { items, ready, remove, total } = useCart();
  const [removed, setRemoved] = useState<string[]>([]);

  // Remove itens que foram vendidos/reservados enquanto estavam na sacola
  useEffect(() => {
    if (!ready || !items.length) return;
    checkAvailability(items.map((i) => i.id)).then((status) => {
      const gone = items.filter((i) => status[i.id]?.status !== "available");
      if (gone.length) {
        setRemoved(gone.map((g) => g.title));
        gone.forEach((g) => remove(g.id));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  if (!ready) return null;

  return (
    <div className="px-4 pb-32 pt-6">
      <h1 className="text-2xl font-bold">Minha sacola</h1>
      {removed.length > 0 && (
        <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          Removemos da sua sacola porque já foram reservados: {removed.join(", ")}.
        </p>
      )}
      {items.length === 0 ? (
        <div className="py-20 text-center">
          <ShoppingBag className="mx-auto size-12 text-stone-300" />
          <p className="mt-4 text-stone-600">Sua sacola está vazia.</p>
          <Link href="/" className={buttonClass("primary", "md", "mt-6")}>Ver itens à venda</Link>
        </div>
      ) : (
        <>
          <ul className="mt-5 divide-y divide-stone-200 overflow-hidden rounded-2xl bg-white ring-1 ring-stone-200">
            {items.map((i) => (
              <li key={i.id} className="flex items-center gap-3 p-3">
                <Link href={`/item/${i.id}`} className="size-20 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {i.image && <img src={i.image} alt="" className="size-full object-cover" />}
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-medium">{i.title}</p>
                  <p className="mt-1 font-bold">{brl(i.price)}</p>
                </div>
                <button onClick={() => remove(i.id)} className="rounded-full p-2 text-stone-400 hover:bg-stone-100 hover:text-red-600 cursor-pointer" aria-label="Remover">
                  <Trash2 className="size-5" />
                </button>
              </li>
            ))}
          </ul>
          <Link href="/" className="mt-4 inline-block text-sm font-medium text-brand-700 underline">+ Continuar escolhendo</Link>

          <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white px-4 pt-3">
            <div className="mx-auto flex max-w-6xl items-center gap-4">
              <div>
                <p className="text-xs text-stone-500">Total ({items.length} {items.length === 1 ? "item" : "itens"})</p>
                <p className="text-xl font-bold">{brl(total)}</p>
              </div>
              <Link href="/finalizar" className={buttonClass("primary", "lg", "flex-1")}>Finalizar compra</Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
