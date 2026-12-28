"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Camera, Loader2, Star, X } from "lucide-react";
import { CATEGORIES } from "@/config/store";
import { buttonClass, Input, Label, Select, Textarea } from "./ui";
import { saveItemAction } from "@/app/actions/admin";
import { cn, imageUrl } from "@/lib/utils";

type Item = {
  id: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  price: number;
  originalPrice: number | null;
  dimensions: string | null;
  status: string;
  featured: boolean;
  images: string[];
};

/** Reduz a foto no próprio celular antes de enviar (máx. 1600px, JPEG). */
async function resize(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    return blob ? new File([blob], "foto.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

const toReais = (c: number | null | undefined) => (c ? (c / 100).toFixed(2).replace(".", ",") : "");

export function ItemForm({ item }: { item?: Item }) {
  const router = useRouter();
  const [keep, setKeep] = useState<string[]>(item?.images ?? []);
  const [added, setAdded] = useState<{ file: File; url: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const resized = await Promise.all(Array.from(files).map(resize));
    setAdded((a) => [...a, ...resized.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
    setBusy(false);
    if (fileInput.current) fileInput.current.value = "";
  };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.delete("photos");
    fd.set("keep", JSON.stringify(keep));
    added.forEach((a) => fd.append("photos", a.file));
    setError(null);
    start(async () => {
      const res = await saveItemAction(fd);
      if (res.error) return setError(res.error);
      router.push("/admin?aba=itens&salvo=1");
      router.refresh();
    });
  };

  const total = keep.length + added.length;

  return (
    <form onSubmit={submit} className="space-y-5 pb-28">
      {item && <input type="hidden" name="id" value={item.id} />}

      <section className="rounded-2xl bg-white p-4 ring-1 ring-stone-200">
        <Label>Fotos <span className="font-normal text-stone-500">(a primeira é a capa)</span></Label>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {keep.map((f, i) => (
            <Thumb key={f} src={imageUrl(f)} cover={i === 0} onRemove={() => setKeep(keep.filter((x) => x !== f))} />
          ))}
          {added.map((a, i) => (
            <Thumb key={a.url} src={a.url} cover={keep.length === 0 && i === 0} onRemove={() => setAdded(added.filter((x) => x !== a))} />
          ))}
          <button type="button" onClick={() => fileInput.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-stone-300 text-stone-500 cursor-pointer">
            {busy ? <Loader2 className="size-6 animate-spin" /> : <Camera className="size-6" />}
            <span className="text-xs font-medium">{total ? "Mais fotos" : "Adicionar fotos"}</span>
          </button>
        </div>
        <input ref={fileInput} type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
      </section>

      <section className="space-y-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
        <div>
          <Label htmlFor="title">Nome do item</Label>
          <Input id="title" name="title" required defaultValue={item?.title} placeholder="Ex.: Sofá 3 lugares retrátil" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="price">Preço (R$)</Label>
            <Input id="price" name="price" required inputMode="decimal" defaultValue={toReais(item?.price)} placeholder="450,00" />
          </div>
          <div>
            <Label htmlFor="originalPrice" hint="(opcional)">Paguei (R$)</Label>
            <Input id="originalPrice" name="originalPrice" inputMode="decimal" defaultValue={toReais(item?.originalPrice)} placeholder="1.200,00" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="category">Categoria</Label>
            <Select id="category" name="category" defaultValue={item?.category ?? "sala"}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
            </Select>
          </div>
          <div>
            <Label htmlFor="condition">Estado</Label>
            <Select id="condition" name="condition" defaultValue={item?.condition ?? "usado"}>
              <option value="novo">Novo</option>
              <option value="seminovo">Seminovo</option>
              <option value="usado">Usado, bom estado</option>
            </Select>
          </div>
        </div>
        <div>
          <Label htmlFor="dimensions" hint="(opcional)">Medidas</Label>
          <Input id="dimensions" name="dimensions" defaultValue={item?.dimensions ?? ""} placeholder="2,10 m x 0,90 m x 0,95 m" />
        </div>
        <div>
          <Label htmlFor="description" hint="(opcional)">Descrição</Label>
          <Textarea id="description" name="description" rows={4} defaultValue={item?.description} placeholder="Marca, tempo de uso, detalhes, pequenos defeitos..." />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="status">Situação</Label>
            <Select id="status" name="status" defaultValue={item?.status ?? "available"}>
              <option value="available">Disponível</option>
              <option value="reserved">Reservado</option>
              <option value="sold">Vendido</option>
            </Select>
          </div>
          <label className="mt-7 flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" name="featured" defaultChecked={item?.featured} className="size-5 accent-brand-600" />
            <Star className="size-4 text-amber-500" /> Destaque
          </label>
        </div>
      </section>

      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white px-4 pt-3">
        <div className="mx-auto max-w-3xl space-y-2">
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button disabled={pending || busy} className={buttonClass("primary", "lg", "w-full")}>
            {pending && <Loader2 className="size-5 animate-spin" />}
            {item ? "Salvar alterações" : "Publicar item"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Thumb({ src, cover, onRemove }: { src: string; cover: boolean; onRemove: () => void }) {
  return (
    <div className={cn("relative aspect-square overflow-hidden rounded-xl bg-stone-100", cover && "ring-2 ring-brand-600")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="size-full object-cover" />
      {cover && <span className="absolute bottom-1 left-1 rounded bg-brand-600 px-1.5 text-[10px] font-semibold text-white">Capa</span>}
      <button type="button" onClick={onRemove} className="absolute right-1 top-1 flex size-7 items-center justify-center rounded-full bg-black/60 text-white cursor-pointer" aria-label="Remover foto">
        <X className="size-4" />
      </button>
    </div>
  );
}
