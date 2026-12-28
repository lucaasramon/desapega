"use client";

import { useActionState } from "react";
import { Lock } from "lucide-react";
import { buttonClass, Input, Label } from "@/components/ui";
import { loginAction } from "@/app/actions/admin";

export default function AdminLogin() {
  const [state, action, pending] = useActionState(loginAction, null);
  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <form action={action} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 ring-1 ring-stone-200">
        <div className="flex size-12 items-center justify-center rounded-xl bg-stone-900 text-white"><Lock className="size-5" /></div>
        <h1 className="text-xl font-bold">Painel do vendedor</h1>
        {state?.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
        <div>
          <Label htmlFor="password">Senha</Label>
          <Input id="password" name="password" type="password" required autoFocus />
        </div>
        <button disabled={pending} className={buttonClass("dark", "lg", "w-full")}>Entrar</button>
      </form>
    </div>
  );
}
