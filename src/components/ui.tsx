import * as React from "react";
import { cn } from "@/lib/utils";

export function buttonClass(variant: "primary" | "dark" | "outline" | "ghost" | "danger" = "primary", size: "md" | "lg" | "sm" = "md", className?: string) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer",
    {
      primary: "bg-brand-600 text-white hover:bg-brand-700 shadow-sm",
      dark: "bg-stone-900 text-white hover:bg-stone-800",
      outline: "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50",
      ghost: "text-stone-700 hover:bg-stone-100",
      danger: "bg-red-600 text-white hover:bg-red-700",
    }[variant],
    { sm: "h-9 px-3 text-sm", md: "h-11 px-5 text-sm", lg: "h-13 px-6 text-base" }[size],
    className,
  );
}

const field = "w-full rounded-xl border border-stone-300 bg-white px-4 text-base text-stone-900 placeholder:text-stone-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(field, "h-12", props.className)} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(field, "py-3", props.className)} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(field, "h-12", props.className)} />;
}

export function Label({ children, hint, htmlFor }: { children: React.ReactNode; hint?: string; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-stone-800">
      {children}
      {hint && <span className="ml-1 font-normal text-stone-500">{hint}</span>}
    </label>
  );
}

export function StatusTag({ status }: { status: string }) {
  if (status === "sold") return <span className="rounded-full bg-stone-900 px-2.5 py-1 text-xs font-semibold text-white">Vendido</span>;
  if (status === "reserved") return <span className="rounded-full bg-amber-400 px-2.5 py-1 text-xs font-semibold text-amber-950">Reservado</span>;
  return null;
}
