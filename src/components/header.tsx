"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "./cart";

export function Header({ name }: { name: string }) {
  const { items } = useCart();
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand-600 text-base text-white">📦</span>
          <span className="truncate">{name}</span>
        </Link>
        <Link href="/sacola" className="relative flex items-center gap-2 rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white" aria-label="Minha sacola">
          <ShoppingBag className="size-4" />
          <span className="hidden sm:inline">Sacola</span>
          {items.length > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-brand-500 text-xs font-bold">{items.length}</span>
          )}
        </Link>
      </div>
    </header>
  );
}
