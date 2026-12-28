import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { logoutAction } from "@/app/actions/admin";

export function AdminHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link href="/admin" className="font-semibold">Painel</Link>
        <div className="flex items-center gap-1">
          <Link href="/" target="_blank" className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-stone-600 hover:bg-stone-100">
            Ver site <ExternalLink className="size-3.5" />
          </Link>
          <form action={logoutAction}>
            <button className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 cursor-pointer" aria-label="Sair"><LogOut className="size-4" /></button>
          </form>
        </div>
      </div>
    </header>
  );
}
