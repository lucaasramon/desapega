// Fotos dos itens.
// Na Vercel (BLOB_READ_WRITE_TOKEN definido): vão para o Vercel Blob e o banco
// guarda a URL completa. Sem o token (no computador): vão para UPLOAD_DIR e o
// banco guarda só o nome do arquivo, servido por /fotos/[file].

import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { del, put } from "@vercel/blob";

export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || "./data/uploads");

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

export async function saveImage(file: File): Promise<string> {
  const ext = TYPES[file.type];
  if (!ext) throw new Error("Formato de imagem não suportado (use JPG, PNG ou WEBP).");
  if (file.size > 8 * 1024 * 1024) throw new Error("Foto muito grande (máx. 8 MB).");
  const name = `${Date.now().toString(36)}-${randomBytes(6).toString("hex")}.${ext}`;

  if (useBlob()) {
    const blob = await put(`fotos/${name}`, file, { access: "public", contentType: file.type });
    return blob.url;
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return name;
}

export async function deleteImage(name: string) {
  if (/^https?:\/\//.test(name)) {
    if (useBlob()) await del(name).catch(() => {});
    return;
  }
  if (!/^[\w.-]+$/.test(name)) return;
  await unlink(path.join(UPLOAD_DIR, name)).catch(() => {});
}
