import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { images } from "@/lib/utils";
import { AdminHeader } from "@/components/admin-header";
import { ItemForm } from "@/components/item-form";
import { deleteItemAction } from "@/app/actions/admin";

export default async function EditItem({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const item = await db.item.findUnique({ where: { id: (await params).id } });
  if (!item) notFound();
  return (
    <>
      <AdminHeader />
      <div className="mx-auto max-w-3xl px-4 pt-5">
        <div className="flex items-center justify-between">
          <Link href="/admin?aba=itens" className="inline-flex items-center gap-1.5 text-sm text-stone-500"><ArrowLeft className="size-4" /> Itens</Link>
          <form action={deleteItemAction}>
            <input type="hidden" name="id" value={item.id} />
            <button className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 cursor-pointer"><Trash2 className="size-4" /> Excluir</button>
          </form>
        </div>
        <h1 className="mb-4 mt-2 text-xl font-bold">Editar item</h1>
        <ItemForm item={{ ...item, images: images(item.images) }} />
      </div>
    </>
  );
}
