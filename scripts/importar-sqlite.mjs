// Copia os itens (e pedidos) do backup do SQLite para o banco Postgres do .env.
// Uso: node scripts/importar-sqlite.mjs [backup/sqlite-export.json]
// Só importa se o banco de destino estiver sem itens, para não duplicar.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
require("@next/env").loadEnvConfig(process.cwd());
const { PrismaClient } = require("@prisma/client");
const db = new PrismaClient();

const file = process.argv[2] || "backup/sqlite-export.json";
const { items, orders } = JSON.parse(readFileSync(file, "utf8"));

const existentes = await db.item.count();
if (existentes > 0) {
  console.error(`O banco de destino já tem ${existentes} itens. Nada foi importado.`);
  process.exit(1);
}

const dates = (o) => ({ ...o, createdAt: new Date(o.createdAt), updatedAt: new Date(o.updatedAt) });
await db.item.createMany({ data: items.map(dates) });
for (const { items: orderItems, ...o } of orders) {
  await db.order.create({ data: { ...dates(o), items: { create: orderItems.map(({ orderId, ...i }) => i) } } });
}
console.log(`Importados: ${items.length} itens e ${orders.length} pedidos.`);
await db.$disconnect();
