"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type CartItem = { id: string; title: string; price: number; image?: string };

type Cart = {
  items: CartItem[];
  ready: boolean;
  add: (item: CartItem) => void;
  remove: (id: string) => void;
  clear: () => void;
  has: (id: string) => boolean;
  total: number;
};

const Ctx = createContext<Cart | null>(null);
const KEY = "sacola-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setItems(JSON.parse(localStorage.getItem(KEY) || "[]"));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, ready]);

  const add = useCallback((item: CartItem) => setItems((s) => (s.some((x) => x.id === item.id) ? s : [...s, item])), []);
  const remove = useCallback((id: string) => setItems((s) => s.filter((x) => x.id !== id)), []);
  const clear = useCallback(() => setItems([]), []);
  const has = useCallback((id: string) => items.some((x) => x.id === id), [items]);
  const total = items.reduce((a, i) => a + i.price, 0);

  return <Ctx.Provider value={{ items, ready, add, remove, clear, has, total }}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart fora do CartProvider");
  return c;
}
