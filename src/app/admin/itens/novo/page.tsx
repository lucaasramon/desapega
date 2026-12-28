import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { AdminHeader } from "@/components/admin-header";
import { ItemForm } from "@/components/item-form";

export default async function NovoItem() {
  await requireAdmin();
  return (
    <>
      <AdminHeader />
      <div className="mx-auto max-w-3xl px-4 pt-5">
        <Link href="/admin?aba=itens" className="inline-flex items-center gap-1.5 text-sm text-stone-500"><ArrowLeft className="size-4" /> Itens</Link>
        <h1 className="mb-4 mt-2 text-xl font-bold">Novo item</h1>
        <ItemForm />
      </div>
    </>
  );
}
