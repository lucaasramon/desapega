"use client";

import { useRef, useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

export function Gallery({ photos, title, dim }: { photos: string[]; title: string; dim?: boolean }) {
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  if (!photos.length) {
    return <div className="flex aspect-square items-center justify-center bg-stone-100 text-stone-400 sm:rounded-2xl"><ImageOff className="size-10" /></div>;
  }
  const go = (i: number) => {
    track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" });
    setIndex(i);
  };
  return (
    <div>
      <div className="relative">
        <div
          ref={track}
          onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          className="no-scrollbar flex aspect-square snap-x snap-mandatory overflow-x-auto bg-stone-100 sm:rounded-2xl"
        >
          {photos.map((p, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={p} src={p} alt={`${title} — foto ${i + 1}`} className={cn("size-full shrink-0 snap-center object-cover", dim && "opacity-60 grayscale")} />
          ))}
        </div>
        {photos.length > 1 && (
          <>
            <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">{index + 1}/{photos.length}</span>
            <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
              {photos.map((_, i) => (
                <button key={i} onClick={() => go(i)} aria-label={`Foto ${i + 1}`} className={cn("h-2 rounded-full bg-white/80 transition-all cursor-pointer", i === index ? "w-5 bg-white" : "w-2")} />
              ))}
            </div>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div className="no-scrollbar mt-2 hidden gap-2 overflow-x-auto sm:flex">
          {photos.map((p, i) => (
            <button key={p} onClick={() => go(i)} className={cn("size-16 shrink-0 overflow-hidden rounded-lg ring-2 cursor-pointer", i === index ? "ring-brand-600" : "ring-transparent")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
