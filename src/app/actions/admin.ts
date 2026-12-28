"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkPassword, login, logout, requireAdmin } from "@/lib/auth";
import { deleteImage, saveImage } from "@/lib/uploads";
import { images, parseBRL } from "@/lib/utils";
import { notificarPagamentoConfirmado } from "@/lib/whatsapp";
import { cancelPayment } from "@/lib/payments";

export async function loginAction(_: unknown, fd: FormData) {
  await new Promise((r) => setTimeout(r, 400)); // dificulta tentativa e erro
  if (!checkPassword(String(fd.get("password") || ""))) return { error: "Senha incorreta." };
  await login();
  redirect("/admin");
}

export async function logoutAction() {
  await logout();
  redirect("/admin/entrar");
}

const itemSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(2, "Informe o nome do item."),
  description: z.string().trim().max(3000).default(""),
  category: z.string(),
  condition: z.enum(["novo", "seminovo", "usado"]),
  price: z.string(),
  originalPrice: z.string().optional(),
  dimensions: z.string().trim().optional(),
  status: z.enum(["available", "reserved", "sold"]),
  featured: z.string().optional(),
  keep: z.string().default("[]"),
});

export async function saveItemAction(fd: FormData): Promise<{ error?: string; id?: string }> {
  await requireAdmin();
  const parsed = itemSchema.safeParse(Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const d = parsed.data;
  const price = parseBRL(d.price);
  if (price === null || price <= 0) return { error: "Informe um preço válido." };
  const originalPrice = d.originalPrice ? parseBRL(d.originalPrice) : null;

  const existing = d.id ? await db.item.findUnique({ where: { id: d.id } }) : null;
  const keep = images(d.keep);
  const newFiles = fd.getAll("photos").filter((f): f is File => typeof f !== "string" && f.size > 0);

  const saved: string[] = [];
  try {
    for (const f of newFiles) saved.push(await saveImage(f));
  } catch (e) {
    for (const s of saved) await deleteImage(s);
    return { error: (e as Error).message };
  }
  // Fotos removidas na edição
  if (existing) for (const old of images(existing.images)) if (!keep.includes(old)) await deleteImage(old);

  const data = {
    title: d.title,
    description: d.description,
    category: d.category,
    condition: d.condition,
    price,
    originalPrice: originalPrice && originalPrice > 0 ? originalPrice : null,
    dimensions: d.dimensions || null,
    status: d.status,
    featured: d.featured === "on",
    images: JSON.stringify([...keep, ...saved]),
  };
  const item = existing ? await db.item.update({ where: { id: existing.id }, data }) : await db.item.create({ data });
  revalidatePath("/");
  revalidatePath("/admin");
  return { id: item.id };
}

export async function setItemStatusAction(fd: FormData) {
  await requireAdmin();
  await db.item.update({ where: { id: String(fd.get("id")) }, data: { status: String(fd.get("status")) } });
  revalidatePath("/admin");
}

export async function deleteItemAction(fd: FormData) {
  await requireAdmin();
  const item = await db.item.findUnique({ where: { id: String(fd.get("id")) } });
  if (!item) return;
  for (const f of images(item.images)) await deleteImage(f);
  await db.item.delete({ where: { id: item.id } });
  revalidatePath("/admin");
  redirect("/admin?aba=itens");
}

export async function setOrderStatusAction(fd: FormData) {
  await requireAdmin();
  const order = await db.order.findUnique({ where: { id: String(fd.get("id")) }, include: { items: true } });
  if (!order) return;
  const status = String(fd.get("status"));
  const ids = order.items.map((i) => i.itemId);
  await db.$transaction([
    db.order.update({ where: { id: order.id }, data: { status } }),
    db.item.updateMany({
      where: { id: { in: ids } },
      data: { status: status === "paid" ? "sold" : status === "canceled" ? "available" : "reserved" },
    }),
  ]);
  if (status === "paid" && order.status !== "paid") notificarPagamentoConfirmado(order.id);
  if (status === "canceled" && order.status === "pending") await cancelPayment(order.asaasPaymentId, order.code);
  revalidatePath("/admin");
}
