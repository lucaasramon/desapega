import Link from "next/link";
import { ImageOff } from "lucide-react";
import { brl, discount, imageUrl, images, cn } from "@/lib/utils";
import { StatusTag } from "./ui";

type Props = { id: string; title: string; price: number; originalPrice: number | null; status: string; images: string; condition: string };

export function ItemCard({ item }: { item: Props }) {
  const photo = images(item.images)[0];
  const off = discount(item.price, item.originalPrice);
  const unavailable = item.status !== "available";
  return (
    <Link href={`/item/${item.id}`} className="group block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-stone-200 transition hover:shadow-md">
      <div className="relative aspect-square bg-stone-100">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl(photo)} alt={item.title} loading="lazy" className={cn("size-full object-cover transition group-hover:scale-[1.02]", unavailable && "opacity-50 grayscale")} />
        ) : (
          <div className="flex size-full items-center justify-center text-stone-400"><ImageOff className="size-8" /></div>
        )}
        <div className="absolute left-2 top-2 flex gap-1">
          <StatusTag status={item.status} />
          {!unavailable && off >= 10 && <span className="rounded-full bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white">-{off}%</span>}
        </div>
      </div>
      <div className="p-3">
        <p className="line-clamp-2 min-h-10 text-sm font-medium leading-snug text-stone-800">{item.title}</p>
        <div className="mt-1.5 flex items-baseline gap-1.5">
          <span className={cn("text-lg font-bold", unavailable ? "text-stone-400 line-through" : "text-stone-900")}>{brl(item.price)}</span>
          {item.originalPrice && off > 0 && !unavailable && <span className="text-xs text-stone-400 line-through">{brl(item.originalPrice)}</span>}
        </div>
      </div>
    </Link>
  );
}
