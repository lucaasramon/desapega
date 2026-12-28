// Cria itens de exemplo com fotos provisórias (cores lisas). Apague pelo painel depois.
import { PrismaClient } from "@prisma/client";
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";

if (existsSync(".env")) for (const l of readFileSync(".env", "utf8").split(/\r?\n/)) {
  const m = l.match(/^([A-Z_]+)="?(.*?)"?$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
const dir = path.resolve(process.env.UPLOAD_DIR || "./data/uploads");
mkdirSync(dir, { recursive: true });

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (const b of buf) { c = (crc ^ b) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(hex, size = 600) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const row = Buffer.alloc(1 + size * 3);
  for (let x = 0; x < size; x++) row.set([r, g, b], 1 + x * 3);
  const raw = Buffer.concat(Array.from({ length: size }, () => row));
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

const items = [
  { title: "Sofá 3 lugares retrátil e reclinável", category: "sala", condition: "seminovo", price: 120000, originalPrice: 320000, dimensions: "2,10 x 0,95 x 1,00 m", description: "Tecido suede cinza, 2 anos de uso. Sem manchas.", featured: true, colors: ["#9ca3af", "#6b7280"] },
  { title: "Cama box casal com colchão", category: "quarto", condition: "usado", price: 80000, originalPrice: 210000, dimensions: "1,38 x 1,88 m", description: "Colchão de molas ensacadas.", colors: ["#d6d3d1"] },
  { title: "Geladeira Frost Free 400L", category: "eletro", condition: "seminovo", price: 180000, originalPrice: 389900, description: "Funcionando perfeitamente, inox.", featured: true, colors: ["#e5e7eb", "#cbd5e1"] },
  { title: "Mesa de jantar 6 cadeiras", category: "sala", condition: "usado", price: 95000, dimensions: "1,60 x 0,90 m", description: "Madeira maciça. Cadeiras estofadas.", colors: ["#a16207"] },
  { title: "Micro-ondas 30L", category: "cozinha", condition: "usado", price: 25000, originalPrice: 69900, colors: ["#f5f5f4"] },
  { title: "Escrivaninha com gavetas", category: "escritorio", condition: "seminovo", price: 30000, dimensions: "1,20 x 0,60 m", colors: ["#fde68a"] },
  { title: "Kit de vasos com plantas", category: "decoracao", condition: "usado", price: 8000, colors: ["#86efac"] },
  { title: "Guarda-roupa 6 portas", category: "quarto", condition: "usado", price: 60000, status: "reserved", colors: ["#f5f5f4"] },
  { title: "Rack para TV até 65\"", category: "sala", condition: "seminovo", price: 35000, status: "sold", colors: ["#57534e"] },
];

const db = new PrismaClient();
let n = 0;
for (const { colors, ...it } of items) {
  const files = colors.map((c, i) => {
    const name = `demo-${n}-${i}.png`;
    writeFileSync(path.join(dir, name), png(c));
    return name;
  });
  n++;
  await db.item.create({ data: { ...it, images: JSON.stringify(files) } });
}
console.log(`✔ ${items.length} itens de exemplo criados.`);
await db.$disconnect();
