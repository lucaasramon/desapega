import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || "./data/uploads");

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function saveImage(file: File): Promise<string> {
  const ext = TYPES[file.type];
  if (!ext) throw new Error("Formato de imagem não suportado (use JPG, PNG ou WEBP).");
  if (file.size > 8 * 1024 * 1024) throw new Error("Foto muito grande (máx. 8 MB).");
  await mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now().toString(36)}-${randomBytes(6).toString("hex")}.${ext}`;
  await writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return name;
}

export async function deleteImage(name: string) {
  if (!/^[\w.-]+$/.test(name)) return;
  await unlink(path.join(UPLOAD_DIR, name)).catch(() => {});
}
