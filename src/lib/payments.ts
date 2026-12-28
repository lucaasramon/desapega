// Formas de pagamento.
// Sem ASAAS_API_KEY no .env, o pagamento é combinado manualmente (Pix com chave,
// link enviado pelo vendedor). Com a chave, o site cria a cobrança no Asaas e
// manda o comprador para a página de pagamento; o webhook confirma o pedido.

import { CARD_MAX_INSTALLMENTS } from "@/lib/card-fees";
import { brl } from "@/lib/utils";
import { alertar, descreverErro } from "@/lib/whatsapp";

export type PaymentMethod ="pix" | "credito" | "debito" | "boleto";

export const PAYMENT_METHODS: { id: PaymentMethod; label: string; hint: string }[] = [
  { id: "pix", label: "Pix", hint: "Aprovação na hora" },
  { id: "credito", label: "Cartão de crédito", hint: "Parcelamento a combinar" },
  { id: "debito", label: "Cartão de débito", hint: "Pagamento à vista" },
  { id: "boleto", label: "Boleto", hint: "Compensa em até 3 dias úteis" },
];

export function asaasEnabled() {
  return Boolean(process.env.ASAAS_API_KEY);
}

/** Formas disponíveis no checkout. O Asaas não aceita débito online. */
export function availableMethods() {
  if (!asaasEnabled()) return PAYMENT_METHODS;
  return PAYMENT_METHODS.filter((m) => m.id !== "debito").map((m) =>
    m.id === "credito"
      ? { ...m, hint: `Até ${CARD_MAX_INSTALLMENTS}x · com a taxa do cartão` }
      : m.id === "boleto"
        ? { ...m, hint: "Pague até amanhã" }
        : m,
  );
}

export function paymentLabel(id: string, installments?: number | null) {
  const label = PAYMENT_METHODS.find((m) => m.id === id)?.label ?? id;
  return id === "credito" && installments ? `${label} em ${installments}x` : label;
}

export type PaymentResult = { kind: "manual" } | { kind: "redirect"; url: string; paymentId: string };

const BILLING_TYPE: Partial<Record<PaymentMethod, string>> = { pix: "PIX", boleto: "BOLETO", credito: "CREDIT_CARD" };

function asaasBaseUrl() {
  return (process.env.ASAAS_BASE_URL || "https://api.asaas.com/v3").replace(/\/+$/, "");
}

async function asaas<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(asaasBaseUrl() + path, {
    method: init?.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "desapego",
      access_token: process.env.ASAAS_API_KEY!,
    },
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Asaas ${res.status}: ${JSON.stringify(data)}`);
  return data as T;
}

/** Data de hoje + N dias, no fuso de Brasília, no formato AAAA-MM-DD. */
function dueDate(days: number) {
  return new Date(Date.now() + days * 86_400_000).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

async function findOrCreateCustomer(c: { name: string; cpf: string; phone: string }) {
  const found = await asaas<{ data: { id: string }[] }>(`/customers?cpfCnpj=${c.cpf}`);
  if (found.data[0]) return found.data[0].id;
  const created = await asaas<{ id: string }>("/customers", {
    method: "POST",
    body: { name: c.name, cpfCnpj: c.cpf, mobilePhone: c.phone, notificationDisabled: true },
  });
  return created.id;
}

/** Apaga a cobrança no Asaas, para que não possa mais ser paga. Não lança erro: avisa no WhatsApp. */
export async function cancelPayment(paymentId: string | null | undefined, orderCode: string) {
  if (!asaasEnabled() || !paymentId) return;
  try {
    // Parcelado: apaga o parcelamento inteiro, não só a primeira parcela.
    const p = await asaas<{ installment?: string | null }>(`/payments/${paymentId}`);
    await asaas(p.installment ? `/installments/${p.installment}` : `/payments/${paymentId}`, { method: "DELETE" });
  } catch (e) {
    console.error("Falha ao apagar cobrança no Asaas:", e);
    alertar("Não foi possível apagar a cobrança no Asaas", {
      Pedido: orderCode,
      Cobrança: paymentId,
      Erro: descreverErro(e),
      "O que fazer": "Apague a cobrança no painel do Asaas, senão o comprador ainda consegue pagar.",
    }, { chave: `asaas:apagar:${paymentId}` });
  }
}

/** Cria a cobrança. Se o Asaas não estiver configurado (ou falhar), cai no modo manual. */
export async function createPayment(order: {
  code: string;
  /** Valor a cobrar, em centavos (no cartão, já com a taxa). */
  total: number;
  method: PaymentMethod;
  /** Cartão: número de parcelas (1 = à vista). */
  installments?: number | null;
  customer: { name: string; cpf?: string | null; phone: string };
  description: string;
}): Promise<PaymentResult> {
  const billingType = BILLING_TYPE[order.method];
  if (!asaasEnabled() || !billingType || !order.customer.cpf) return { kind: "manual" };

  try {
    const customer = await findOrCreateCustomer({ name: order.customer.name, cpf: order.customer.cpf, phone: order.customer.phone });
    const payment = await asaas<{ id: string; invoiceUrl: string }>("/payments", {
      method: "POST",
      body: {
        customer,
        billingType,
        ...(order.installments && order.installments > 1
          ? { installmentCount: order.installments, totalValue: order.total / 100 }
          : { value: order.total / 100 }),
        // Vence amanhã: sem pagamento, o Asaas avisa (PAYMENT_OVERDUE) no dia
        // seguinte e o pedido é cancelado — a reserva dura no máximo ~2 dias.
        dueDate: dueDate(1),
        description: order.description.slice(0, 500),
        externalReference: order.code,
      },
    });
    return { kind: "redirect", url: payment.invoiceUrl, paymentId: payment.id };
  } catch (e) {
    console.error("Falha ao criar cobrança no Asaas:", e);
    alertar("Falha ao criar cobrança no Asaas", {
      Pedido: order.code,
      Valor: brl(order.total),
      Forma: paymentLabel(order.method, order.installments),
      Erro: descreverErro(e),
      "O que acontece": "O pedido foi criado e o comprador caiu no pagamento manual (WhatsApp).",
    }, { chave: "asaas:cobranca" });
    return { kind: "manual" };
  }
}
