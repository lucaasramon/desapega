// Dados da venda — edite pelo arquivo .env
export const store = {
  name: process.env.STORE_NAME || "Desapego da Mudança",
  seller: process.env.SELLER_NAME || "Vendedor",
  whatsapp: (process.env.SELLER_WHATSAPP || "").replace(/\D/g, ""),
  city: process.env.CITY || "",
  destination: process.env.DESTINATION || "",
  pickupStart: process.env.PICKUP_START || "20/01",
  deadline: process.env.DEADLINE || "31/01",
  pickupInfo: process.env.PICKUP_INFO || "Retirada combinada pelo WhatsApp.",
  pixKey: process.env.PIX_KEY || "",
  pixName: process.env.PIX_NAME || "",
};

export const CATEGORIES: { id: string; label: string; emoji: string }[] = [
  { id: "sala", label: "Sala", emoji: "🛋️" },
  { id: "quarto", label: "Quarto casal", emoji: "🛏️" },
  { id: "quarto-zoe", label: "Quarto da Zoe", emoji: "🧸" },
  { id: "area", label: "Área", emoji: "🧺" },
  { id: "cozinha", label: "Cozinha", emoji: "🍳" },
  { id: "eletro", label: "Eletros", emoji: "🔌" },
  { id: "escritorio", label: "Escritório", emoji: "💻" },
  { id: "decoracao", label: "Decoração", emoji: "🪴" },
  { id: "outros", label: "Outros", emoji: "📦" },
];

export const CONDITIONS: Record<string, string> = {
  novo: "Novo",
  seminovo: "Seminovo",
  usado: "Usado, bom estado",
};

export function categoryLabel(id: string) {
  return CATEGORIES.find((c) => c.id === id)?.label ?? "Outros";
}
