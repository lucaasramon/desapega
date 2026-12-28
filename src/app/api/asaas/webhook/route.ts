// Webhook do Asaas: marca o pedido como pago quando o pagamento é confirmado.
// Configure no Asaas (Integrações → Webhooks) apontando para
//   https://SEU-SITE/api/asaas/webhook
// com o mesmo token definido em ASAAS_WEBHOOK_TOKEN.

import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { cancelPayment } from "@/lib/payments";
import { brl } from "@/lib/utils";
import { alertar, notificarPagamentoConfirmado } from "@/lib/whatsapp";

const PAID_EVENTS = new Set(["PAYMENT_RECEIVED", "PAYMENT_CONFIRMED"]);

function tokenOk(received: string | null) {
  const expected = process.env.ASAAS_WEBHOOK_TOKEN;
  if (!expected || !received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// No cartão parcelado, cada parcela é uma cobrança: todas trazem o mesmo
// `installment` e o mesmo externalReference (código do pedido).
type Payload = { event?: string; payment?: { id?: string; externalReference?: string; value?: number; installment?: string | null } };

export async function POST(req: Request) {
  if (!tokenOk(req.headers.get("asaas-access-token"))) {
    alertar("Webhook do Asaas recusado: token inválido", {
      "O que fazer": "Confira se o token cadastrado no Asaas é igual ao ASAAS_WEBHOOK_TOKEN do .env.",
    }, { nivel: "aviso", chave: "asaas:webhook-token" });
    return new Response("unauthorized", { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as Payload | null;
  if (!body?.event || !body.payment) return Response.json({ ok: true });
  if (body.event === "PAYMENT_OVERDUE") return expirar(body.payment);
  if (!PAID_EVENTS.has(body.event)) return Response.json({ ok: true });

  const order = await db.order.findFirst({
    where: { OR: [{ asaasPaymentId: body.payment.id ?? "" }, { code: body.payment.externalReference ?? "" }] },
    include: { items: true },
  });
  if (!order) {
    alertar("Pagamento recebido no Asaas sem pedido no site", {
      Cobrança: body.payment.id,
      Referência: body.payment.externalReference,
      Valor: body.payment.value != null ? brl(Math.round(body.payment.value * 100)) : undefined,
    }, { nivel: "aviso", chave: `asaas:sem-pedido:${body.payment.installment ?? body.payment.id}` });
    return Response.json({ ok: true });
  }
  if (order.status === "paid") return Response.json({ ok: true });

  if (order.status === "canceled") {
    alertar("Pagamento recebido de um pedido cancelado", {
      Pedido: order.code,
      Comprador: order.customerName,
      Valor: brl(order.total),
      "O que fazer": "Os itens podem ter voltado à venda. Confira no painel antes de vender de novo.",
    }, { nivel: "aviso", chave: `asaas:cancelado:${order.id}` });
  }

  await db.$transaction([
    db.order.update({ where: { id: order.id }, data: { status: "paid" } }),
    db.item.updateMany({ where: { id: { in: order.items.map((i) => i.itemId) } }, data: { status: "sold" } }),
  ]);
  notificarPagamentoConfirmado(order.id);
  revalidatePath("/");
  revalidatePath("/admin");
  return Response.json({ ok: true });
}

/** Cobrança venceu sem pagamento: cancela o pedido e devolve os itens à venda. */
async function expirar(payment: NonNullable<Payload["payment"]>) {
  const order = await db.order.findFirst({
    where: { OR: [{ asaasPaymentId: payment.id ?? "" }, { code: payment.externalReference ?? "" }] },
    include: { items: true },
  });
  if (!order || order.status !== "pending") return Response.json({ ok: true });

  await db.$transaction([
    db.order.update({ where: { id: order.id }, data: { status: "canceled" } }),
    db.item.updateMany({ where: { id: { in: order.items.map((i) => i.itemId) }, status: "reserved" }, data: { status: "available" } }),
  ]);
  await cancelPayment(order.asaasPaymentId, order.code);
  alertar("Pedido cancelado por falta de pagamento", {
    Pedido: order.code,
    Comprador: order.customerName,
    Itens: order.items.map((i) => i.title).join(", "),
    Total: brl(order.total),
    "O que aconteceu": "A cobrança venceu. Os itens voltaram para a venda e a cobrança foi apagada no Asaas.",
  }, { nivel: "aviso", chave: null });
  revalidatePath("/");
  revalidatePath("/admin");
  return Response.json({ ok: true });
}
