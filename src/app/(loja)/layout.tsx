import { CartProvider } from "@/components/cart";
import { Header } from "@/components/header";
import { store } from "@/config/store";

export default function LojaLayout({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <Header name={store.name} />
      <main className="mx-auto max-w-6xl">{children}</main>
      <footer className="mx-auto max-w-6xl px-4 pb-28 pt-10 text-center text-xs text-stone-500">
        {store.seller}
        {store.city && ` · ${store.city}`}
        {store.whatsapp && (
          <>
            {" · "}
            <a href={`https://wa.me/${store.whatsapp}`} className="underline">Falar no WhatsApp</a>
          </>
        )}
      </footer>
    </CartProvider>
  );
}
