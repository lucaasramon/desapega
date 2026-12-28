"use client";

import { useRouter } from "next/navigation";
import { Check, ShoppingBag } from "lucide-react";
import { useCart, type CartItem } from "./cart";
import { buttonClass } from "./ui";
import { brl } from "@/lib/utils";

export function BuyBar({ item, available }: { item: CartItem; available: boolean }) {
  const { add, has, ready } = useCart();
  const router = useRouter();
  const inCart = ready && has(item.id);

  return (
    <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white px-4 pt-3 sm:static sm:border-0 sm:bg-transparent sm:p-0">
      <div className="mx-auto flex max-w-6xl items-center gap-3">
        <div className="sm:hidden">
          <p className="text-xs text-stone-500">Preço</p>
          <p className="text-lg font-bold leading-tight">{brl(item.price)}</p>
        </div>
        {available ? (
          <div className="flex flex-1 gap-2">
            {inCart ? (
              <button onClick={() => router.push("/sacola")} className={buttonClass("dark", "lg", "flex-1")}>
                <Check className="size-5" /> Na sacola · ver
              </button>
            ) : (
              <>
                <button onClick={() => add(item)} className={buttonClass("outline", "lg", "hidden sm:inline-flex")} aria-label="Adicionar à sacola">
                  <ShoppingBag className="size-5" /> Adicionar
                </button>
                <button
                  onClick={() => {
                    add(item);
                    router.push("/sacola");
                  }}
                  className={buttonClass("primary", "lg", "flex-1")}
                >
                  Quero comprar
                </button>
              </>
            )}
          </div>
        ) : (
          <div className={buttonClass("outline", "lg", "flex-1 pointer-events-none text-stone-500")}>Indisponível</div>
        )}
      </div>
    </div>
  );
}
