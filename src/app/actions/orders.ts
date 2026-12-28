"use server";

import { randomInt } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { asaasEnabled, createPayment, type PaymentMethod } from "@/lib/payments";
import { installmentOptions } from "@/lib/card-fees";
import { alertar, descreverErro, notificarNovoPedido } from "@/lib/whatsapp";

export async function checkAvailability(ids: string[]) {
  const items = await db.item.findMany({ where: { id: { in: ids } }, select: { id: true, status: true, price: true, title: true } });
  return Object.fromEntries(items.map((i) => [i.id, i]));
}

const schema = z.object({
  itemIds: z.array(z.string()).min(1, "Sua sacola está vazia."),
  name: z.string().trim().min(2, "Informe seu nome."),
  phone: z.string().trim().refine((p) => p.replace(/\D/g, "").length >= 10, "Informe um WhatsApp com DDD."),
  notes: z.string().trim().max(1000).optional(),
  paymentMethod: z.enum(["pix", "credito", "debito", "boleto"], { message: "Escolha a forma de pagamento." }),
  cpf: z.string().trim().optional(),
  installments: z.number().int().min(1).optional(),
});

function validCpf(cpf: string) {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const dv = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(cpf[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(9) === Number(cpf[9]) && dv(10) === Number(cpf[10]);
}

function newCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => chars[randomInt(chars.length)]).join("");
}

export type CreateOrderResult = { ok: true; code: string; redirect?: string } | { ok: false; error: string; unavailable?: string[] };

export async function createOrder(input: z.input<typeof schema>): Promise<CreateOrderResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const d = parsed.data;
  const cpf = d.cpf?.replace(/\D/g, "") || null;
  if (asaasEnabled()) {
    if (d.paymentMethod === "debito") return { ok: false, error: "Escolha a forma de pagamento." };
    if (!cpf || !validCpf(cpf)) return { ok: false, error: "Informe um CPF válido." };
  }
  const cardWithFee = asaasEnabled() && d.paymentMethod === "credito";

  try {
    const order = await db.$transaction(async (tx) => {
      const items = await tx.item.findMany({ where: { id: { in: d.itemIds } } });
      const unavailable = d.itemIds.filter((id) => items.find((i) => i.id === id)?.status !== "available");
      if (unavailable.length) throw Object.assign(new Error("indisponivel"), { unavailable });
      // Reserva os itens de forma atômica
      const res = await tx.item.updateMany({ where: { id: { in: d.itemIds }, status: "available" }, data: { status: "reserved" } });
      if (res.count !== d.itemIds.length) throw Object.assign(new Error("indisponivel"), { unavailable: [] });

      // Cartão (com Asaas): a taxa vai para o comprador. Recalcula aqui; não confia no navegador.
      const total = items.reduce((a, i) => a + i.price, 0);
      let card: { installments: number; chargedTotal: number } | null = null;
      if (cardWithFee) {
        const option = installmentOptions(total).find((o) => o.n === (d.installments ?? 1));
        if (!option) throw Object.assign(new Error("parcelas"), { userError: "Escolha o número de parcelas de novo." });
        card = { installments: option.n, chargedTotal: option.total };
      }

      let code = newCode();
      while (await tx.order.findUnique({ where: { code } })) code = newCode();
      return tx.order.create({
        data: {
          code,
          customerName: d.name,
          customerPhone: d.phone.replace(/\D/g, ""),
          notes: d.notes || null,
          paymentMethod: d.paymentMethod,
          customerCpf: cpf,
          total,
          installments: card?.installments ?? null,
          chargedTotal: card?.chargedTotal ?? null,
          items: { create: items.map((i) => ({ itemId: i.id, title: i.title, price: i.price })) },
        },
        include: { items: true },
      });
    });

    const payment = await createPayment({
      code: order.code,
      total: order.chargedTotal ?? order.total,
      method: d.paymentMethod as PaymentMethod,
      installments: order.installments,
      customer: { name: order.customerName, cpf, phone: order.customerPhone },
      description: `Pedido ${order.code}: ${order.items.map((i) => i.title).join(", ")}`,
    });
    if (payment.kind === "redirect") {
      await db.order.update({ where: { id: order.id }, data: { asaasPaymentId: payment.paymentId, paymentUrl: payment.url } });
    }
    notificarNovoPedido(order.id);
    return { ok: true, code: order.code, redirect: payment.kind === "redirect" ? payment.url : undefined };
  } catch (e) {
    const unavailable = (e as { unavailable?: string[] }).unavailable;
    if (unavailable) return { ok: false, error: "Ops! Algum item acabou de ser reservado por outra pessoa.", unavailable };
    const userError = (e as { userError?: string }).userError;
    if (userError) return { ok: false, error: userError };
    console.error(e);
    alertar("Erro ao finalizar um pedido", {
      Comprador: d.name,
      WhatsApp: d.phone,
      Pagamento: d.paymentMethod,
      Itens: d.itemIds.length,
      Erro: descreverErro(e),
    }, { chave: `pedido:${descreverErro(e)}` });
    return { ok: false, error: "Não foi possível concluir. Tente novamente." };
  }
}
