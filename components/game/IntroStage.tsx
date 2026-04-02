"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Application, Text } from "pixi.js";
import { AuthOverlay } from "@/components/auth/AuthOverlay";

const LINES = [
  "Luego de siglos de guerra",
  "La humanidad decidio confiar...",
  "Levantamos Oslyn como un santuario de Paz, Ciencia y Progreso",
  "Pero el mundo no estaba preparado",
  "Hoy amenazan con destruir lo que tanto amamos",
  "y tu ... ¿Quien eres?",
] as const;

const BG = "#0a0a0a";
const FADE_MS = 900;
const HOLD_MS = 1400;
const LAST = LINES.length - 1;

function makeStyle(width: number, height: number) {
  const size = Math.max(16, Math.min(30, Math.min(width, height) * 0.042));
  return {
    fontFamily: 'system-ui, "Segoe UI", Roboto, sans-serif',
    fontSize: size,
    fill: 0xffffff,
    align: "center" as const,
    wordWrap: true,
    wordWrapWidth: Math.max(200, width * 0.88),
  };
}

export function IntroStage() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [showAuth, setShowAuth] = useState(false);
  const skipActionRef = useRef<() => void>(() => {});

  const onSkip = useCallback(() => {
    skipActionRef.current();
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let destroyed = false;
    const app = new Application();
    let label: Text | null = null;
    const removeResizeRef = { current: null as null | (() => void) };

    const layout = () => {
      if (!label || !app.renderer) return;
      const w = app.renderer.width;
      const h = app.renderer.height;
      label.style = makeStyle(w, h);
      label.x = w / 2;
      label.y = h / 2;
    };

    void (async () => {
      await app.init({
        resizeTo: host,
        background: BG,
        antialias: true,
        resolution: typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1,
        autoDensity: true,
      });
      if (destroyed) {
        app.destroy(true);
        return;
      }
      host.appendChild(app.canvas as HTMLCanvasElement);
      if (destroyed) {
        app.destroy(true);
        return;
      }

      label = new Text({
        text: LINES[0],
        style: makeStyle(app.renderer.width, app.renderer.height),
      });
      label.anchor.set(0.5);
      label.alpha = 0;
      app.stage.addChild(label);
      layout();

      let lineIndex = 0;
      let phase: "fadeIn" | "hold" | "fadeOut" = "fadeIn";
      let phaseStart = performance.now();
      let skipped = false;

      const finishLastLine = () => {
        if (!label) return;
        skipped = true;
        lineIndex = LAST;
        label.text = LINES[LAST];
        label.alpha = 1;
        layout();
        setShowAuth(true);
      };

      skipActionRef.current = () => {
        if (skipped) return;
        finishLastLine();
      };

      const tick = () => {
        if (destroyed || !label) return;
        if (skipped) return;

        const now = performance.now();
        const elapsed = now - phaseStart;
        const line = LINES[lineIndex];

        label.text = line;
        layout();

        if (lineIndex === LAST) {
          if (phase === "fadeIn") {
            const t = Math.min(1, elapsed / FADE_MS);
            label.alpha = t;
            if (t >= 1) {
              setShowAuth(true);
            }
          }
          return;
        }

        if (phase === "fadeIn") {
          const t = Math.min(1, elapsed / FADE_MS);
          label.alpha = t;
          if (t >= 1) {
            phase = "hold";
            phaseStart = now;
          }
        } else if (phase === "hold") {
          label.alpha = 1;
          if (elapsed >= HOLD_MS) {
            phase = "fadeOut";
            phaseStart = now;
          }
        } else {
          const t = Math.min(1, elapsed / FADE_MS);
          label.alpha = 1 - t;
          if (t >= 1) {
            lineIndex += 1;
            phase = "fadeIn";
            phaseStart = now;
            label.alpha = 0;
          }
        }
      };

      app.ticker.add(tick);

      const onResize = () => layout();
      window.addEventListener("resize", onResize);
      removeResizeRef.current = () =>
        window.removeEventListener("resize", onResize);
    })();

    return () => {
      destroyed = true;
      removeResizeRef.current?.();
      try {
        app.destroy(true, { children: true, texture: true });
      } catch {
        /* init puede no haber terminado */
      }
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Escape") {
        e.preventDefault();
        onSkip();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onSkip]);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#0a0a0a]">
      <div ref={hostRef} className="absolute inset-0 h-full w-full" />

      {!showAuth ? (
        <button
          type="button"
          onClick={onSkip}
          className="pointer-events-auto absolute bottom-4 right-4 z-20 min-h-11 min-w-[5.5rem] rounded-lg border border-white/25 bg-black/50 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm hover:bg-black/70"
        >
          Saltar
        </button>
      ) : null}

      {showAuth ? <AuthOverlay /> : null}

      {!showAuth ? (
        <p className="pointer-events-none absolute bottom-4 left-4 z-20 max-w-[min(100%,18rem)] text-xs text-zinc-500">
          Espacio o Escape para saltar la intro.
        </p>
      ) : null}
    </div>
  );
}
