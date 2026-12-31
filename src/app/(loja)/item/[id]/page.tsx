import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, MessageCircle, Ruler, Sparkles, Tag } from "lucide-react";
import { db } from "@/lib/db";
import { store, CONDITIONS, categoryLabel } from "@/config/store";
import { brl, discount, imageUrl, images, whatsappLink } from "@/lib/utils";
import { Gallery } from "@/components/gallery";
import { BuyBar } from "@/components/buy-buttons";
import { StatusTag } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const item = await db.item.findUnique({ where: { id: (await params).id } });
  if (!item) return {};
  const photo = images(item.images)[0];
  return { title: `${item.title} — ${brl(item.price)}`, openGraph: { title: `${item.title} — ${brl(item.price)}`, images: photo ? [imageUrl(photo)] : [] } };
}

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await db.item.findUnique({ where: { id } });
  if (!item) notFound();
  const photos = images(item.images).map(imageUrl);
  const off = discount(item.price, item.originalPrice);
  const available = item.status === "available";

  return (
    <div className="pb-24 sm:px-4 sm:pb-0 sm:pt-6">
      <Link href="/" className="hidden items-center gap-1.5 pb-4 text-sm font-medium text-stone-500 hover:text-stone-900 sm:inline-flex">
        <ArrowLeft className="size-4" /> Voltar
      </Link>
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-10">
        <div className="relative">
          <Link href="/" className="absolute left-3 top-3 z-10 flex size-10 items-center justify-center rounded-full bg-white/90 shadow sm:hidden" aria-label="Voltar">
            <ArrowLeft className="size-5" />
          </Link>
          <Gallery photos={photos} title={item.title} dim={!available} />
        </div>

        <div className="space-y-5 px-4 sm:px-0">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <StatusTag status={item.status} />
              <span className="text-xs font-medium uppercase tracking-wide text-stone-500">{categoryLabel(item.category)}</span>
            </div>
            <h1 className="text-2xl font-bold leading-tight">{item.title}</h1>
            <div className="mt-3 flex flex-wrap items-baseline gap-2">
              <span className="text-3xl font-bold">{brl(item.price)}</span>
              {item.originalPrice && off > 0 && (
                <>
                  <span className="text-stone-400 line-through">{brl(item.originalPrice)}</span>
                  <span className="rounded-full bg-brand-100 px-2 py-0.5 text-sm font-semibold text-brand-800">{off}% off</span>
                </>
              )}
            </div>
            <p className="mt-1 text-sm text-stone-500">Pix, crédito ou débito</p>
          </div>

          <div className="hidden sm:block">
            <BuyBar item={{ id: item.id, title: item.title, price: item.price, image: photos[0] }} available={available} />
          </div>

          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-white p-3 ring-1 ring-stone-200">
              <dt className="flex items-center gap-1.5 text-stone-500"><Sparkles className="size-4" /> Estado</dt>
              <dd className="mt-0.5 font-medium">{CONDITIONS[item.condition] ?? item.condition}</dd>
            </div>
            {item.dimensions && (
              <div className="rounded-xl bg-white p-3 ring-1 ring-stone-200">
                <dt className="flex items-center gap-1.5 text-stone-500"><Ruler className="size-4" /> Medidas</dt>
                <dd className="mt-0.5 font-medium">{item.dimensions}</dd>
              </div>
            )}
          </dl>

          {item.description && (
            <div>
              <h2 className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold"><Tag className="size-4" /> Detalhes</h2>
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-stone-700">{item.description}</p>
            </div>
          )}

          <div className="rounded-xl bg-brand-50 p-4 text-sm text-brand-900 ring-1 ring-brand-200">
            <p className="font-semibold">Retirada</p>
            <p className="mt-0.5">{store.pickupInfo}{store.deadline && ` Prazo: de ${store.pickupStart} até ${store.deadline}.`}</p>
          </div>

          {store.whatsapp && (
            <a
              href={whatsappLink(store.whatsapp, `Olá! Tenho interesse no item "${item.title}" (${brl(item.price)}). Ainda está disponível?`)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl border border-emerald-600 py-3 text-sm font-semibold text-emerald-700"
            >
              <MessageCircle className="size-4" /> Tirar dúvida pelo WhatsApp
            </a>
          )}
        </div>
      </div>
      <div className="sm:hidden">
        <BuyBar item={{ id: item.id, title: item.title, price: item.price, image: photos[0] }} available={available} />
      </div>
    </div>
  );
}
