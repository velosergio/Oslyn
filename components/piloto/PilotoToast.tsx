"use client";

import { useEffect, useRef } from "react";

export type PilotoToastPayload = {
  message: string;
  variant: "error" | "default";
};

export function PilotoToast({
  toast,
  onDismiss,
}: {
  toast: PilotoToastPayload | null;
  onDismiss: () => void;
}) {
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!toast) return;
    const ms = toast.variant === "error" ? 5200 : 4000;
    const id = window.setTimeout(() => onDismissRef.current(), ms);
    return () => window.clearTimeout(id);
  }, [toast]);

  if (!toast) return null;

  const isError = toast.variant === "error";

  return (
    <div
      className="pointer-events-none fixed bottom-4 left-4 right-4 z-[45] flex justify-center sm:left-auto sm:right-4 sm:justify-end"
      aria-live="polite"
    >
      <div
        role="alert"
        className={`pointer-events-auto flex max-w-md items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-xl backdrop-blur-md ${
          isError
            ? "border-red-500/35 bg-zinc-950/95 text-red-50/95"
            : "border-amber-500/30 bg-zinc-950/95 text-amber-100/95"
        }`}
      >
        <p className="min-w-0 flex-1 leading-snug">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          className={`shrink-0 rounded-md px-1.5 py-0.5 text-lg leading-none opacity-70 hover:opacity-100 ${
            isError ? "text-red-200" : "text-amber-200"
          }`}
          aria-label="Cerrar notificación"
        >
          ×
        </button>
      </div>
    </div>
  );
}
