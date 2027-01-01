import Link from "next/link";
import { MessageCircle, Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { paymentLabel } from "@/lib/payments";
import { brl, cn, formatPhone, imageUrl, images, whatsappLink } from "@/lib/utils";
import { AdminHeader } from "@/components/admin-header";
import { buttonClass, StatusTag } from "@/components/ui";
import { setItemStatusAction, setOrderStatusAction } from "@/app/actions/admin";

export const dynamic = "force-dynamic";

const ORDER_STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: "Aguardando pagamento", cls: "bg-amber-100 text-amber-900" },
  paid: { label: "Pago", cls: "bg-emerald-100 text-emerald-900" },
  canceled: { label: "Cancelado", cls: "bg-stone-200 text-stone-600" },
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ aba?: string; salvo?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const tab = sp.aba === "itens" ? "itens" : "pedidos";
  const [items, orders] = await Promise.all([
    db.item.findMany({ orderBy: { createdAt: "desc" } }),
    db.order.findMany({ include: { items: true }, orderBy: { createdAt: "desc" } }),
  ]);
  // Itens que não estão em nenhum pedido ativo (reservados ou vendidos "por fora").
  const inOrder = new Set(orders.filter((o) => o.status !== "canceled").flatMap((o) => o.items.map((i) => i.itemId)));
  const outside = items.filter((i) => !inOrder.has(i.id));
  const sum = (list: { price: number }[]) => list.reduce((a, i) => a + i.price, 0);
  const sold = orders.filter((o) => o.status === "paid").reduce((a, o) => a + o.total, 0) + sum(outside.filter((i) => i.status === "sold"));
  const waiting = orders.filter((o) => o.status === "pending");
  const available = items.filter((i) => i.status === "available");
  const reserved = sum(outside.filter((i) => i.status === "reserved"));
  const pendingTotal = waiting.reduce((a, o) => a + o.total, 0);
  const grandTotal = sold + pendingTotal + reserved + sum(outside.filter((i) => i.status === "available"));
  orders.sort((a, b) => (a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1));

  return (
    <>
      <AdminHeader />
      <div className="mx-auto max-w-5xl px-4 pb-24 pt-5">
        <Stat label="Valor total (vendido + reservado + falta vender)" value={brl(grandTotal)} />
        <div className="mt-2 grid grid-cols-3 gap-2 sm:mt-4 sm:gap-4">
          <Stat label="Vendido" value={brl(sold)} />
          <Stat label="Reservado" value={brl(pendingTotal + reserved)} hint={waiting.length ? `${brl(pendingTotal)} aguardando pagamento` : undefined} />
          <Stat label="Falta vender" value={brl(sum(available))} hint={`${available.length} item(ns)`} />
        </div>

        <div className="mt-5 flex gap-2">
          {(["pedidos", "itens"] as const).map((t) => (
            <Link key={t} href={`/admin?aba=${t}`} className={cn("rounded-full px-4 py-2 text-sm font-semibold", tab === t ? "bg-stone-900 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200")}>
              {t === "pedidos" ? `Pedidos${waiting.length ? ` (${waiting.length})` : ""}` : `Itens (${items.length})`}
            </Link>
          ))}
        </div>

        {sp.salvo && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Item salvo e publicado ✅</p>}

        {tab === "pedidos" && (
          <div className="mt-4 space-y-3">
            {orders.length === 0 && <p className="py-16 text-center text-stone-500">Nenhum pedido ainda. Divulgue o link do site! 🙂</p>}
            {orders.map((o) => (
              <div key={o.id} className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{o.customerName} <span className="font-mono text-xs text-stone-400">#{o.code}</span></p>
                    <p className="text-sm text-stone-500">{formatPhone(o.customerPhone)} · {o.createdAt.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</p>
                  </div>
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", ORDER_STATUS[o.status].cls)}>{ORDER_STATUS[o.status].label}</span>
                </div>
                <ul className="mt-3 space-y-1 text-sm">
                  {o.items.map((i) => (
                    <li key={i.id} className="flex justify-between gap-3"><span className="text-stone-700">{i.title}</span><span>{brl(i.price)}</span></li>
                  ))}
                </ul>
                <div className="mt-2 flex justify-between border-t border-stone-100 pt-2 text-sm font-bold"><span>Total · {paymentLabel(o.paymentMethod, o.installments)}</span><span>{brl(o.total)}</span></div>
                {o.chargedTotal && o.chargedTotal !== o.total && (
                  <p className="text-xs text-stone-500">Comprador paga {brl(o.chargedTotal)} no cartão (taxa de {brl(o.chargedTotal - o.total)} por conta dele). Você recebe {brl(o.total)}.</p>
                )}
                <p className="mt-1 text-xs text-stone-500">{o.notes && `Obs.: ${o.notes}`}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a href={whatsappLink(o.customerPhone.length <= 11 ? `55${o.customerPhone}` : o.customerPhone, `Olá, ${o.customerName.split(" ")[0]}! Sobre o seu pedido #${o.code} de ${brl(o.total)}...`)} target="_blank" rel="noreferrer" className={buttonClass("outline", "sm", "text-emerald-700")}>
                    <MessageCircle className="size-4" /> WhatsApp
                  </a>
                  {o.status === "pending" && (
                    <>
                      <StatusButton id={o.id} status="paid" label="Marcar como pago" variant="primary" />
                      <StatusButton id={o.id} status="canceled" label="Cancelar" variant="ghost" />
                    </>
                  )}
                  {o.status === "canceled" && <StatusButton id={o.id} status="pending" label="Reabrir" variant="ghost" />}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "itens" && (
          <div className="mt-4 space-y-2">
            {items.length === 0 && <p className="py-16 text-center text-stone-500">Cadastre seu primeiro item pelo botão abaixo.</p>}
            {items.map((i) => {
              const photo = images(i.images)[0];
              return (
                <div key={i.id} className="flex items-center gap-3 rounded-2xl bg-white p-2 pr-3 ring-1 ring-stone-200">
                  <Link href={`/admin/itens/${i.id}`} className="size-16 shrink-0 overflow-hidden rounded-xl bg-stone-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {photo && <img src={imageUrl(photo)} alt="" className="size-full object-cover" />}
                  </Link>
                  <Link href={`/admin/itens/${i.id}`} className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{i.title}</p>
                    <p className="text-sm font-bold">{brl(i.price)} <StatusTag status={i.status} /></p>
                  </Link>
                  <form action={setItemStatusAction} className="shrink-0">
                    <input type="hidden" name="id" value={i.id} />
                    <input type="hidden" name="status" value={i.status === "sold" ? "available" : "sold"} />
                    <button className="rounded-lg px-2 py-1.5 text-xs font-medium text-stone-600 ring-1 ring-stone-200 cursor-pointer">{i.status === "sold" ? "Revender" : "Vendido"}</button>
                  </form>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Link href="/admin/itens/novo" className="pb-safe fixed bottom-4 right-4 z-30 flex items-center gap-2 rounded-full bg-brand-600 px-5 py-3.5 font-semibold text-white shadow-lg">
        <Plus className="size-5" /> Novo item
      </Link>
    </>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-stone-200 sm:p-4">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="mt-0.5 truncate text-base font-bold sm:text-xl">{value}</p>
      {hint && <p className="truncate text-xs text-stone-400">{hint}</p>}
    </div>
  );
}

function StatusButton({ id, status, label, variant }: { id: string; status: string; label: string; variant: "primary" | "ghost" }) {
  return (
    <form action={setOrderStatusAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button className={buttonClass(variant, "sm")}>{label}</button>
    </form>
  );
}
