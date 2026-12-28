import { notFound } from "next/navigation";
import { CheckCircle2, Clock, CreditCard, MessageCircle, XCircle } from "lucide-react";
import { db } from "@/lib/db";
import { store } from "@/config/store";
import { paymentLabel } from "@/lib/payments";
import { brl, whatsappLink } from "@/lib/utils";
import { CopyButton } from "@/components/copy";

export const dynamic = "force-dynamic";

export default async function PedidoPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ novo?: string }> }) {
  const { code } = await params;
  const { novo } = await searchParams;
  const order = await db.order.findUnique({ where: { code: code.toUpperCase() }, include: { items: true } });
  if (!order) notFound();
  // No cartão, o total cobrado inclui a taxa (paga pelo comprador).
  const cobrado = order.chargedTotal ?? order.total;

  const message = [
    `Olá! Fiz o pedido *${order.code}* no site:`,
    ...order.items.map((i) => `• ${i.title} — ${brl(i.price)}`),
    `*Total: ${brl(cobrado)}*`,
    `Pagamento: ${paymentLabel(order.paymentMethod, order.installments)}`,
    `Nome: ${order.customerName}`,
    order.notes ? `Obs.: ${order.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const status = {
    pending: { icon: Clock, color: "text-amber-600 bg-amber-50", title: novo ? "Pedido feito! Itens reservados 🎉" : "Aguardando pagamento", text: "Seus itens estão reservados. Siga as instruções abaixo para pagar." },
    paid: { icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50", title: "Pagamento confirmado!", text: "Obrigado! Em breve entraremos em contato com você." },
    canceled: { icon: XCircle, color: "text-red-600 bg-red-50", title: "Pedido cancelado", text: "Este pedido foi cancelado e os itens voltaram para a venda." },
  }[order.status as "pending" | "paid" | "canceled"];
  const Icon = status.icon;

  return (
    <div className="mx-auto max-w-xl px-4 pb-16 pt-8">
      <div className="text-center">
        <div className={`mx-auto flex size-16 items-center justify-center rounded-full ${status.color}`}><Icon className="size-8" /></div>
        <h1 className="mt-4 text-2xl font-bold">{status.title}</h1>
        <p className="mt-1 text-stone-600">{status.text}</p>
        <p className="mt-3 text-sm text-stone-500">Número do pedido: <span className="font-mono text-base font-bold text-stone-900">{order.code}</span></p>
      </div>

      {order.status === "pending" && (
        <div className="mt-8 space-y-4">
          <div className="rounded-2xl bg-white p-5 ring-1 ring-stone-200">
            <p className="text-sm font-semibold text-stone-500">Como pagar · {paymentLabel(order.paymentMethod, order.installments)}</p>
            {order.paymentUrl ? (
              <div className="mt-3 space-y-3">
                <p className="text-[15px]">Pague <strong>{order.installments && order.installments > 1 ? `${order.installments}x (total ${brl(cobrado)})` : brl(cobrado)}</strong> com segurança pelo Asaas. A confirmação aparece aqui automaticamente.</p>
                <p className="text-sm text-stone-500">Pague até amanhã. Depois disso o pedido é cancelado e os itens voltam para a venda.</p>
                <a href={order.paymentUrl} className="flex h-13 items-center justify-center gap-2 rounded-xl bg-brand-600 text-base font-semibold text-white shadow-sm">
                  <CreditCard className="size-5" /> Pagar agora
                </a>
              </div>
            ) : order.paymentMethod === "pix" && store.pixKey ? (
              <div className="mt-3 space-y-3">
                <p className="text-[15px]">Faça um Pix de <strong>{brl(order.total)}</strong> para a chave abaixo e envie o comprovante pelo WhatsApp:</p>
                <div className="flex items-center gap-2 rounded-xl bg-stone-100 p-2 pl-4">
                  <code className="min-w-0 flex-1 break-all font-mono text-sm">{store.pixKey}</code>
                  <CopyButton value={store.pixKey} label="Copiar chave" />
                </div>
                {store.pixName && <p className="text-sm text-stone-500">Favorecido: {store.pixName}</p>}
              </div>
            ) : (
              <p className="mt-3 text-[15px]">
                Envie o pedido pelo WhatsApp e eu te mando o {order.paymentMethod === "boleto" ? "boleto" : order.paymentMethod === "pix" ? "Pix" : "link de pagamento"} de <strong>{brl(order.total)}</strong> em seguida.
              </p>
            )}
          </div>
          {store.whatsapp && (
            <a href={whatsappLink(store.whatsapp, message)} target="_blank" rel="noreferrer" className="flex h-13 items-center justify-center gap-2 rounded-xl bg-emerald-600 text-base font-semibold text-white shadow-sm">
              <MessageCircle className="size-5" /> Enviar pedido pelo WhatsApp
            </a>
          )}
        </div>
      )}

      <div className="mt-6 rounded-2xl bg-white p-5 ring-1 ring-stone-200">
        <ul className="space-y-2 text-sm">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-3">
              <span className="text-stone-700">{i.title}</span>
              <span className="shrink-0 font-medium">{brl(i.price)}</span>
            </li>
          ))}
        </ul>
        {cobrado !== order.total && (
          <div className="mt-3 flex justify-between border-t border-stone-200 pt-3 text-sm text-stone-600">
            <span>Taxa do cartão ({order.installments}x)</span>
            <span>{brl(cobrado - order.total)}</span>
          </div>
        )}
        <div className="mt-3 flex justify-between border-t border-stone-200 pt-3 font-bold">
          <span>Total</span>
          <span>{brl(cobrado)}</span>
        </div>
      </div>
      <p className="mt-6 text-center text-xs text-stone-500">Guarde este link para acompanhar seu pedido.</p>
    </div>
  );
}
