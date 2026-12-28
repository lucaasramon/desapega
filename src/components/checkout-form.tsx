"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowLeft, Barcode, CreditCard, Loader2, QrCode, Wallet } from "lucide-react";
import { useCart } from "@/components/cart";
import { buttonClass, Input, Label, Textarea } from "@/components/ui";
import type { PaymentMethod } from "@/lib/payments";
import { brl, cn } from "@/lib/utils";
import { createOrder } from "@/app/actions/orders";

const ICONS: Record<PaymentMethod, React.ElementType> = { pix: QrCode, credito: CreditCard, debito: Wallet, boleto: Barcode };

function maskPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function maskCpf(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  return d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

export function CheckoutForm({ methods, askCpf }: { methods: { id: PaymentMethod; label: string; hint: string }[]; askCpf: boolean }) {
  const { items, ready, total, clear, remove } = useCart();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [cpf, setCpf] = useState("");
  const [delivery, setDelivery] = useState<"retirada" | "entrega">("retirada");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [payment, setPayment] = useState<PaymentMethod | "">("");

  if (!ready) return null;
  if (!items.length) {
    return (
      <div className="px-4 py-20 text-center">
        <p className="text-stone-600">Sua sacola está vazia.</p>
        <Link href="/" className={buttonClass("primary", "md", "mt-6")}>Ver itens</Link>
      </div>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!payment) return setError("Escolha a forma de pagamento.");
    start(async () => {
      const res = await createOrder({
        itemIds: items.map((i) => i.id),
        name,
        phone,
        deliveryMethod: delivery,
        address,
        notes,
        paymentMethod: payment,
        cpf: askCpf ? cpf : undefined,
      });
      if (!res.ok) {
        setError(res.error);
        res.unavailable?.forEach((id) => remove(id));
        return;
      }
      clear();
      if (res.redirect) window.location.href = res.redirect;
      else router.push(`/pedido/${res.code}?novo=1`);
    });
  };

  return (
    <form onSubmit={submit} className="px-4 pb-36 pt-6">
      <Link href="/sacola" className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-500"><ArrowLeft className="size-4" /> Sacola</Link>
      <h1 className="mt-2 text-2xl font-bold">Finalizar compra</h1>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="space-y-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200 sm:p-6">
            <h2 className="font-semibold">1. Seus dados</h2>
            <div>
              <Label htmlFor="name">Nome</Label>
              <Input id="name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="phone" hint="(vamos combinar por lá)">WhatsApp</Label>
              <Input id="phone" required type="tel" inputMode="tel" autoComplete="tel" placeholder="(11) 99999-8888" value={phone} onChange={(e) => setPhone(maskPhone(e.target.value))} />
            </div>
            {askCpf && (
              <div>
                <Label htmlFor="cpf" hint="(exigido para gerar a cobrança)">CPF</Label>
                <Input id="cpf" required inputMode="numeric" placeholder="000.000.000-00" value={cpf} onChange={(e) => setCpf(maskCpf(e.target.value))} />
              </div>
            )}
          </section>

          <section className="space-y-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200 sm:p-6">
            <h2 className="font-semibold">2. Como vai levar?</h2>
            <div className="grid grid-cols-2 gap-3">
              {([
                ["retirada", "Vou retirar", "Busco no local"],
                ["entrega", "Preciso de entrega", "Frete a combinar"],
              ] as const).map(([v, l, h]) => (
                <button type="button" key={v} onClick={() => setDelivery(v)} className={cn("rounded-xl p-3 text-left ring-1 cursor-pointer", delivery === v ? "bg-brand-50 ring-2 ring-brand-600" : "ring-stone-200")}>
                  <p className="text-sm font-semibold">{l}</p>
                  <p className="text-xs text-stone-500">{h}</p>
                </button>
              ))}
            </div>
            {delivery === "entrega" && (
              <div>
                <Label htmlFor="address">Endereço de entrega</Label>
                <Textarea id="address" rows={2} required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Rua, número, bairro, cidade" />
              </div>
            )}
            <div>
              <Label htmlFor="notes" hint="(opcional)">Observações</Label>
              <Textarea id="notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Melhor dia/horário para retirar, dúvidas..." />
            </div>
          </section>

          <section className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-stone-200 sm:p-6">
            <h2 className="font-semibold">3. Forma de pagamento</h2>
            <div className="grid grid-cols-2 gap-3">
              {methods.map((m) => {
                const Icon = ICONS[m.id];
                return (
                  <button type="button" key={m.id} onClick={() => setPayment(m.id)} className={cn("flex flex-col items-start gap-2 rounded-xl p-3 text-left ring-1 cursor-pointer", payment === m.id ? "bg-brand-50 ring-2 ring-brand-600" : "ring-stone-200")}>
                    <Icon className={cn("size-6", payment === m.id ? "text-brand-700" : "text-stone-500")} />
                    <div>
                      <p className="text-sm font-semibold">{m.label}</p>
                      <p className="text-xs text-stone-500">{m.hint}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="h-fit space-y-3 rounded-2xl bg-white p-4 ring-1 ring-stone-200 sm:p-6 lg:sticky lg:top-20">
          <h2 className="font-semibold">Resumo</h2>
          <ul className="space-y-2 text-sm">
            {items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3">
                <span className="line-clamp-1 text-stone-600">{i.title}</span>
                <span className="shrink-0 font-medium">{brl(i.price)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-stone-200 pt-3 font-bold">
            <span>Total</span>
            <span>{brl(total)}</span>
          </div>
          <p className="text-xs text-stone-500">{askCpf ? "Ao confirmar, os itens ficam reservados e você vai para a página de pagamento." : "Ao confirmar, os itens ficam reservados para você enquanto combinamos o pagamento."}</p>
        </aside>
      </div>

      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white px-4 pt-3">
        <div className="mx-auto max-w-6xl space-y-2">
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={pending} className={buttonClass("primary", "lg", "w-full")}>
            {pending && <Loader2 className="size-5 animate-spin" />}
            Confirmar pedido · {brl(total)}
          </button>
        </div>
      </div>
    </form>
  );
}
