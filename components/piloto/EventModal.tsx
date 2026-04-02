"use client";

import { useEffect, useRef, useState } from "react";
import type { EventPresentation } from "@/lib/piloto/events/engine";

function EventBodyWithLinks({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s)]+)/gi);
  return (
    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-zinc-300">
      {parts.map((part, i) =>
        /^https?:\/\//i.test(part) ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sky-300 underline decoration-sky-500/50 underline-offset-2 hover:text-sky-200"
          >
            {part}
          </a>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </p>
  );
}

function EventHero({
  imageSrc,
  iconKey,
}: {
  imageSrc: string | null;
  iconKey: string | null;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [imageSrc]);
  const showImage = Boolean(imageSrc) && !imgFailed;
  const emojiOrTextIcon =
    iconKey?.trim() && !iconKey.startsWith("/") ? iconKey.trim() : null;
  const pathIcon = iconKey?.startsWith("/") ? iconKey : null;

  return (
    <div className="relative isolate min-h-[160px] w-full overflow-hidden rounded-t-xl bg-gradient-to-br from-violet-950/90 via-zinc-900 to-zinc-950">
      {showImage && imageSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageSrc}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-95"
          onError={() => setImgFailed(true)}
        />
      ) : null}
      <div
        className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/55 to-transparent"
        aria-hidden
      />
      <div className="relative flex min-h-[160px] flex-col items-center justify-center gap-3 px-6 py-8 text-center">
        {pathIcon ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={pathIcon}
            alt=""
            className="relative z-[1] h-20 w-20 rounded-2xl border border-white/15 bg-black/30 object-contain p-2 shadow-lg backdrop-blur-sm"
          />
        ) : emojiOrTextIcon ? (
          <span
            className="relative z-[1] flex h-24 w-24 items-center justify-center rounded-2xl border border-white/15 bg-black/35 text-5xl leading-none shadow-lg backdrop-blur-sm"
            aria-hidden
          >
            {emojiOrTextIcon}
          </span>
        ) : showImage ? null : (
          <span
            className="relative z-[1] flex h-24 w-24 items-center justify-center rounded-2xl border border-dashed border-white/20 bg-black/25 text-3xl text-zinc-500"
            aria-hidden
          >
            ◆
          </span>
        )}
        {emojiOrTextIcon && showImage ? (
          <span
            className="relative z-[1] -mt-1 rounded-full border border-white/20 bg-black/50 px-3 py-1 text-2xl leading-none shadow-md backdrop-blur-sm"
            aria-hidden
          >
            {emojiOrTextIcon}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function EventModal({
  open,
  presentation,
  onClose,
}: {
  open: boolean;
  presentation: EventPresentation | null;
  onClose: () => void;
}) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open || !presentation) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-[3px]">
      <div
        className="absolute inset-0 cursor-default"
        aria-hidden
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="piloto-event-title"
        aria-describedby="piloto-event-description"
        className="relative z-[1] max-h-[min(90dvh,680px)] w-full max-w-md overflow-y-auto rounded-xl border border-amber-500/20 bg-zinc-900 shadow-2xl shadow-black/50 ring-1 ring-amber-500/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-amber-500/15 bg-amber-950/25 px-5 py-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-200/95">
            Evento
          </p>
          <p className="mt-0.5 text-[10px] text-amber-100/50">Nueva notificación</p>
        </div>

        <EventHero imageSrc={presentation.imageSrc} iconKey={presentation.iconKey} />

        <div className="p-5 pt-4">
          <h2 id="piloto-event-title" className="text-lg font-semibold tracking-tight text-white">
            {presentation.title}
          </h2>
          <div id="piloto-event-description" className="mt-4">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
              Descripción
            </p>
            <EventBodyWithLinks text={presentation.body} />
          </div>
          <p className="mt-4 rounded-lg border border-emerald-500/25 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-100/95">
            <span className="font-medium text-emerald-200/90">Efectos: </span>
            {presentation.effectsLine}
          </p>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="mt-5 w-full rounded-lg bg-amber-100 py-2.5 text-sm font-medium text-zinc-900 hover:bg-amber-50"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
