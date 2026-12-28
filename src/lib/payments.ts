// Formas de pagamento. Hoje o pagamento é combinado manualmente (Pix com chave,
// link de cartão/boleto enviado pelo vendedor). Quando escolher uma plataforma
// (Mercado Pago, PagSeguro, Asaas, Stripe...), basta implementar createPayment()
// e redirecionar o comprador para o link retornado.

export type PaymentMethod = "pix" | "credito" | "debito" | "boleto";

export const PAYMENT_METHODS: { id: PaymentMethod; label: string; hint: string }[] = [
  { id: "pix", label: "Pix", hint: "Aprovação na hora" },
  { id: "credito", label: "Cartão de crédito", hint: "Parcelamento a combinar" },
  { id: "debito", label: "Cartão de débito", hint: "Pagamento à vista" },
  { id: "boleto", label: "Boleto", hint: "Compensa em até 3 dias úteis" },
];

export function paymentLabel(id: string) {
  return PAYMENT_METHODS.find((m) => m.id === id)?.label ?? id;
}

export type PaymentResult = { kind: "manual" } | { kind: "redirect"; url: string };

/** Ponto de integração futura com a plataforma de pagamento. */
export async function createPayment(_order: { code: string; total: number; method: PaymentMethod }): Promise<PaymentResult> {
  return { kind: "manual" };
}
