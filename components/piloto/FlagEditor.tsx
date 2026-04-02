"use client";

import type { CSSProperties } from "react";
import type { FlagConfig, FlagLayout } from "@/lib/piloto/types";
import {
  FLAG_LAYOUT_OPTIONS,
  FLAG_MAX_COLORS,
  FLAG_MIN_COLORS,
  flagStyleFromConfig,
  randomFlagFull,
} from "@/lib/piloto/flag-style";

export { defaultFlag, randomFlag, randomFlagFull } from "@/lib/piloto/flag-style";

function flagStyle(f: FlagConfig): CSSProperties {
  return flagStyleFromConfig(f);
}

function randomHex(): string {
  return `#${Math.floor(Math.random() * 0xffffff)
    .toString(16)
    .padStart(6, "0")}`;
}

export function FlagEditor({
  value,
  onChange,
}: {
  value: FlagConfig;
  onChange: (f: FlagConfig) => void;
}) {
  const colors = value.colors.length ? value.colors : ["#808080"];

  const setColors = (next: string[]) => {
    const clamped = next.slice(0, FLAG_MAX_COLORS);
    if (clamped.length < FLAG_MIN_COLORS) return;
    onChange({ ...value, colors: clamped });
  };

  const updateColor = (index: number, hex: string) => {
    const next = [...colors];
    next[index] = hex;
    onChange({ ...value, colors: next });
  };

  const removeColor = (index: number) => {
    if (colors.length <= FLAG_MIN_COLORS) return;
    const next = colors.filter((_, i) => i !== index);
    onChange({ ...value, colors: next });
  };

  const addColor = () => {
    if (colors.length >= FLAG_MAX_COLORS) return;
    setColors([...colors, randomHex()]);
  };

  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <div
        className="h-24 w-full rounded-md border border-white/15 shadow-inner"
        style={flagStyle({ ...value, colors })}
        role="img"
        aria-label="Vista previa de bandera"
      />
      <button
        type="button"
        onClick={() => onChange(randomFlagFull())}
        className="w-full rounded-lg border border-amber-400/55 bg-amber-950/55 py-2 text-sm font-medium text-amber-50 shadow-sm hover:bg-amber-900/55"
        title="Colores, cantidad y disposición al azar"
      >
        Aleatorizar bandera
      </button>
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-zinc-400">Colores ({colors.length}/{FLAG_MAX_COLORS})</span>
          <button
            type="button"
            onClick={addColor}
            disabled={colors.length >= FLAG_MAX_COLORS}
            className="rounded-lg border border-white/20 bg-zinc-800 px-2 py-1 text-xs text-white enabled:hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Añadir color
          </button>
        </div>
        <ul className="flex flex-col gap-2">
          {colors.map((c, i) => (
            <li key={i} className="flex items-end gap-2">
              <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-zinc-400">
                Color {i + 1}
                <input
                  type="color"
                  value={c}
                  onChange={(e) => updateColor(i, e.target.value)}
                  className="h-9 w-full min-w-0 cursor-pointer rounded border border-white/20 bg-zinc-900"
                />
              </label>
              <button
                type="button"
                onClick={() => removeColor(i)}
                disabled={colors.length <= FLAG_MIN_COLORS}
                className="shrink-0 rounded-lg border border-white/15 bg-zinc-900 px-2 py-2 text-xs text-zinc-300 enabled:hover:bg-red-950/60 enabled:hover:text-red-200 disabled:cursor-not-allowed disabled:opacity-35"
                aria-label={`Quitar color ${i + 1}`}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      </div>
      <label className="flex flex-col gap-1 text-xs text-zinc-400">
        Disposición
        <select
          value={value.layout}
          onChange={(e) =>
            onChange({
              ...value,
              layout: e.target.value as FlagLayout,
            })
          }
          className="rounded-lg border border-white/20 bg-zinc-900 px-3 py-2 text-sm text-white"
        >
          {FLAG_LAYOUT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export function FlagMini({ flag }: { flag: FlagConfig }) {
  const colors = flag.colors.length ? flag.colors : ["#808080"];
  return (
    <span
      className="inline-block h-6 w-10 shrink-0 rounded-sm border border-white/20"
      style={flagStyle({ ...flag, colors })}
      aria-hidden
    />
  );
}
