import type { CSSProperties } from "react";
import type { FlagConfig, FlagLayout } from "./types";

export const FLAG_MAX_COLORS = 6;
export const FLAG_MIN_COLORS = 1;

export const FLAG_LAYOUT_OPTIONS: { value: FlagLayout; label: string }[] = [
  { value: "stripes-h", label: "Franjas horizontales" },
  { value: "stripes-v", label: "Franjas verticales" },
  { value: "stripes-diag-ltr", label: "Diagonal ↘" },
  { value: "stripes-diag-rtl", label: "Diagonal ↙" },
  { value: "quarters", label: "Cuatro cuarteles" },
  { value: "cross", label: "Cruz escandinava" },
  { value: "saltire", label: "Aspas (San Andrés)" },
  { value: "border", label: "Marco concéntrico" },
  { value: "rings", label: "Anillos (diana)" },
];

const ALL_LAYOUTS = FLAG_LAYOUT_OPTIONS.map((o) => o.value);

function linearStripeGradient(angle: string, colors: string[]): string {
  const n = colors.length;
  if (n === 1) return colors[0]!;
  const parts: string[] = [];
  for (let i = 0; i < n; i++) {
    const start = (i / n) * 100;
    const end = ((i + 1) / n) * 100;
    parts.push(`${colors[i]} ${start}% ${end}%`);
  }
  return `linear-gradient(${angle}, ${parts.join(", ")})`;
}

function radialRings(colors: string[]): string {
  const n = colors.length;
  if (n === 1) return colors[0]!;
  const parts: string[] = [];
  for (let i = 0; i < n; i++) {
    const lo = (i / n) * 100;
    const hi = ((i + 1) / n) * 100;
    parts.push(`${colors[i]} ${lo}% ${hi}%`);
  }
  return `radial-gradient(circle, ${parts.join(", ")})`;
}

export function flagStyleFromConfig(f: FlagConfig): CSSProperties {
  const colors = f.colors.length > 0 ? f.colors : ["#888888"];
  const n = colors.length;

  switch (f.layout) {
    case "stripes-h":
      return { background: linearStripeGradient("to bottom", colors) };
    case "stripes-v":
      return { background: linearStripeGradient("to right", colors) };
    case "stripes-diag-ltr":
      return { background: linearStripeGradient("135deg", colors) };
    case "stripes-diag-rtl":
      return { background: linearStripeGradient("45deg", colors) };
    case "quarters": {
      const q = [0, 1, 2, 3].map((i) => colors[i % n]!);
      return {
        background: `conic-gradient(${q[0]} 0deg 90deg, ${q[1]} 90deg 180deg, ${q[2]} 180deg 270deg, ${q[3]} 270deg 360deg)`,
      };
    }
    case "cross": {
      const a = colors[0]!;
      const b = colors[1] ?? a;
      const c = colors[2] ?? b;
      return {
        background: `linear-gradient(to right, transparent 38%, ${b} 38%, ${b} 62%, transparent 62%), linear-gradient(to bottom, transparent 38%, ${c} 38%, ${c} 62%, transparent 62%), ${a}`,
      };
    }
    case "saltire": {
      const a = colors[0]!;
      const b = colors[1] ?? a;
      const c = colors[2] ?? b;
      return {
        background: `linear-gradient(45deg, transparent 42%, ${b} 42%, ${b} 58%, transparent 58%), linear-gradient(-45deg, transparent 42%, ${c} 42%, ${c} 58%, transparent 58%), ${a}`,
      };
    }
    case "border": {
      const inner = colors[0]!;
      if (n === 1) return { background: inner };
      const layers = colors
        .slice(1)
        .map((col, i) => `inset 0 0 0 ${(i + 1) * 8}px ${col}`);
      return {
        background: inner,
        boxShadow: layers.join(", "),
      };
    }
    case "rings":
      return { background: radialRings(colors) };
    default:
      return { background: linearStripeGradient("to bottom", colors) };
  }
}

function randomHex(): string {
  return `#${Math.floor(Math.random() * 0xffffff)
    .toString(16)
    .padStart(6, "0")}`;
}

/** Bandera inicial aleatoria (colores y disposición). Siempre 2 o 3 colores; el editor sigue permitiendo hasta `FLAG_MAX_COLORS`. */
export function randomFlag(): FlagConfig {
  const numColors = 2 + Math.floor(Math.random() * 2);
  const colors = Array.from({ length: numColors }, () => randomHex());
  const layout = ALL_LAYOUTS[Math.floor(Math.random() * ALL_LAYOUTS.length)]!;
  return { colors, layout };
}

/** Bandera completamente aleatoria: cantidad de colores entre mínimo y máximo, tonos y disposición al azar. */
export function randomFlagFull(): FlagConfig {
  const span = FLAG_MAX_COLORS - FLAG_MIN_COLORS + 1;
  const numColors = FLAG_MIN_COLORS + Math.floor(Math.random() * span);
  const colors = Array.from({ length: numColors }, () => randomHex());
  const layout = ALL_LAYOUTS[Math.floor(Math.random() * ALL_LAYOUTS.length)]!;
  return { colors, layout };
}

export function defaultFlag(): FlagConfig {
  return {
    colors: ["#c41e3a", "#ffffff", "#1a3a5c"],
    layout: "stripes-h",
  };
}
