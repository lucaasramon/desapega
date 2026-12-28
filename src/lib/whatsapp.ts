// Avisos no WhatsApp via Evolution API (mesmo modelo da Zolie):
//  - Vendas: cada pedido novo e cada pagamento confirmado;
//  - Alertas: erros no fluxo de compra e no servidor.
// Destino: WHATSAPP_GRUPO_VENDAS / WHATSAPP_GRUPO_ALERTAS (id do grupo, ex.
// 1203630xxxxxxxx@g.us, ou um número com DDI+DDD). Sem eles, vai para o
// SELLER_WHATSAPP. Tudo roda depois da resposta (`after`): a Evolution fora do
// ar nunca atrasa nem quebra uma compra ou o webhook do Asaas.
//
// Usa `console` de propósito: uma falha do próprio WhatsApp não pode virar
// alerta no WhatsApp (loop).

import { after } from "next/server";
import { store } from "@/config/store";
import { db } from "@/lib/db";
import { paymentLabel } from "@/lib/payments";
import { brl } from "@/lib/utils";

const TIMEOUT_MS = 15_000;
const EXEMPLO = "5511999998888";

function config() {
  return {
    url: (process.env.EVOLUTION_API_URL || "").replace(/\/+$/, ""),
    key: process.env.EVOLUTION_API_KEY || "",
    instance: process.env.EVOLUTION_INSTANCE || "",
    appUrl: (process.env.APP_URL || "").replace(/\/+$/, ""),
  };
}

function seller() {
  return store.whatsapp && store.whatsapp !== EXEMPLO ? store.whatsapp : "";
}

const destinoVendas = () => process.env.WHATSAPP_GRUPO_VENDAS || seller();
const destinoAlertas = () => process.env.WHATSAPP_GRUPO_ALERTAS || seller();

function configurado() {
  const c = config();
  return Boolean(c.url && c.key && c.instance);
}

async function enviarTexto(destino: string, texto: string) {
  const c = config();
  const res = await fetch(`${c.url}/message/sendText/${c.instance}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: c.key },
    body: JSON.stringify({ number: destino, text: texto }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Evolution ${res.status}: ${(await res.text().catch(() => "")).slice(0, 300)}`);
}

/** Depois da resposta da requisição; fora de uma requisição, em segundo plano. */
function agendar(tarefa: () => Promise<void>) {
  const seguro = () => tarefa().catch((e) => console.error("[whatsapp] falha ao enviar aviso", e));
  try {
    after(seguro);
  } catch {
    void seguro();
  }
}

function linkWhatsapp(telefone: string) {
  const d = telefone.replace(/\D/g, "");
  return d.length >= 10 ? `https://wa.me/${d.startsWith("55") && d.length >= 12 ? d : `55${d}`}` : null;
}

function formatarTelefone(t: string) {
  const d = t.replace(/\D/g, "");
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : t;
}

type Evento = "novo" | "pago";

async function mensagemPedido(orderId: string, evento: Evento) {
  const o = await db.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!o) return null;
  const zap = linkWhatsapp(o.customerPhone);
  const { appUrl } = config();
  return [
    evento === "pago" ? `💰 *PAGAMENTO CONFIRMADO* — Pedido *${o.code}*` : `🛍️ *NOVO PEDIDO* — Pedido *${o.code}*`,
    evento === "novo" ? (o.paymentUrl ? "_Itens reservados, aguardando pagamento no Asaas_" : "_Itens reservados, aguardando contato para pagar_") : "_Itens marcados como vendidos_",
    "",
    `👤 *Comprador:* ${o.customerName}`,
    `📱 ${formatarTelefone(o.customerPhone)}${zap ? ` · ${zap}` : ""}`,
    o.notes ? `📝 ${o.notes}` : null,
    "",
    "*Itens*",
    ...o.items.map((i) => `▪️ ${i.title} — ${brl(i.price)}`),
    "",
    `💵 *Total: ${brl(o.total)}* — ${paymentLabel(o.paymentMethod, o.installments)}`,
    o.chargedTotal && o.chargedTotal !== o.total
      ? `💳 Comprador paga ${brl(o.chargedTotal)} no cartão (taxa de ${brl(o.chargedTotal - o.total)} por conta dele)`
      : null,
    appUrl ? `\n🔗 ${appUrl}/admin` : null,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

function notificarPedido(orderId: string, evento: Evento) {
  if (!configurado() || !destinoVendas()) return;
  agendar(async () => {
    const texto = await mensagemPedido(orderId, evento);
    if (texto) await enviarTexto(destinoVendas(), texto);
  });
}

export const notificarNovoPedido = (orderId: string) => notificarPedido(orderId, "novo");
export const notificarPagamentoConfirmado = (orderId: string) => notificarPedido(orderId, "pago");

// O mesmo erro costuma vir em rajada (ex.: Asaas fora do ar derruba todo
// checkout). Avisa uma vez por chave a cada 10 min.
const JANELA_MS = 10 * 60_000;
const ultimos = new Map<string, number>();

function deveAlertar(chave: string) {
  const agora = Date.now();
  const ultimo = ultimos.get(chave);
  if (ultimo && agora - ultimo < JANELA_MS) return false;
  ultimos.set(chave, agora);
  if (ultimos.size > 500) ultimos.delete(ultimos.keys().next().value as string);
  return true;
}

export function descreverErro(e: unknown) {
  if (e == null) return undefined;
  return e instanceof Error ? e.message : String(e);
}

export function alertar(titulo: string, detalhes: Record<string, unknown> = {}, opts: { nivel?: "erro" | "aviso"; chave?: string | null } = {}) {
  if (!configurado() || !destinoAlertas()) return;
  const { nivel = "erro", chave } = opts;
  if (chave !== null && !deveAlertar(chave ?? titulo)) return;
  const linhas = Object.entries(detalhes)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `• *${k}:* ${typeof v === "string" ? v : JSON.stringify(v)}`.slice(0, 600));
  const hora = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
  const texto = [`${nivel === "erro" ? "🚨" : "⚠️"} *${titulo}*`, `_${store.name}_`, ...linhas, `_${hora}_`].join("\n");
  agendar(() => enviarTexto(destinoAlertas(), texto));
}
