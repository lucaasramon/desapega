import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";

mkdirSync("data/uploads", { recursive: true });
if (existsSync(".env")) {
  console.log("✔ .env já existe.");
  process.exit(0);
}
let env = readFileSync(".env.example", "utf8");
env = env.replace(/^SESSION_SECRET=.*$/m, `SESSION_SECRET="${randomBytes(32).toString("base64url")}"`);
env = env.replace(/^ADMIN_PASSWORD=.*$/m, `ADMIN_PASSWORD="mudanca123"`);
writeFileSync(".env", env);
console.log("✔ .env criado. Senha do painel: mudanca123 (troque no .env)");
