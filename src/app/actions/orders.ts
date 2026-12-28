"use server";

import { randomInt } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { createPayment, type PaymentMethod } from "@/lib/payments";

export async function checkAvailability(ids: string[]) {
  const items = await db.item.findMany({ where: { id: { in: ids } }, select: { id: true, status: true, price: true, title: true } });
  return Object.fromEntries(items.map((i) => [i.id, i]));
}

const schema = z.object({
  itemIds: z.array(z.string()).min(1, "Sua sacola está vazia."),
  name: z.string().trim().min(2, "Informe seu nome."),
  phone: z.string().trim().refine((p) => p.replace(/\D/g, "").length >= 10, "Informe um WhatsApp com DDD."),
  deliveryMethod: z.enum(["retirada", "entrega"]),
  address: z.string().trim().optional(),
  notes: z.string().trim().max(1000).optional(),
  paymentMethod: z.enum(["pix", "credito", "debito", "boleto"], { message: "Escolha a forma de pagamento." }),
});

function newCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => chars[randomInt(chars.length)]).join("");
}

export type CreateOrderResult = { ok: true; code: string; redirect?: string } | { ok: false; error: string; unavailable?: string[] };

export async function createOrder(input: z.input<typeof schema>): Promise<CreateOrderResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const d = parsed.data;
  if (d.deliveryMethod === "entrega" && !d.address) return { ok: false, error: "Informe o endereço de entrega." };

  try {
    const order = await db.$transaction(async (tx) => {
      const items = await tx.item.findMany({ where: { id: { in: d.itemIds } } });
      const unavailable = d.itemIds.filter((id) => items.find((i) => i.id === id)?.status !== "available");
      if (unavailable.length) throw Object.assign(new Error("indisponivel"), { unavailable });
      // Reserva os itens de forma atômica
      const res = await tx.item.updateMany({ where: { id: { in: d.itemIds }, status: "available" }, data: { status: "reserved" } });
      if (res.count !== d.itemIds.length) throw Object.assign(new Error("indisponivel"), { unavailable: [] });

      let code = newCode();
      while (await tx.order.findUnique({ where: { code } })) code = newCode();
      return tx.order.create({
        data: {
          code,
          customerName: d.name,
          customerPhone: d.phone.replace(/\D/g, ""),
          deliveryMethod: d.deliveryMethod,
          address: d.deliveryMethod === "entrega" ? d.address : null,
          notes: d.notes || null,
          paymentMethod: d.paymentMethod,
          total: items.reduce((a, i) => a + i.price, 0),
          items: { create: items.map((i) => ({ itemId: i.id, title: i.title, price: i.price })) },
        },
      });
    });

    const payment = await createPayment({ code: order.code, total: order.total, method: d.paymentMethod as PaymentMethod });
    return { ok: true, code: order.code, redirect: payment.kind === "redirect" ? payment.url : undefined };
  } catch (e) {
    const unavailable = (e as { unavailable?: string[] }).unavailable;
    if (unavailable) return { ok: false, error: "Ops! Algum item acabou de ser reservado por outra pessoa.", unavailable };
    console.error(e);
    return { ok: false, error: "Não foi possível concluir. Tente novamente." };
  }
}
