"use client";

import type { DevPointsAllocation } from "@/lib/piloto/types";
import { totalDevPoints } from "@/lib/piloto/dev-points";

export { DEFAULT_DEV_POINTS } from "@/lib/piloto/dev-points";

const LABELS: { key: keyof DevPointsAllocation; label: string }[] = [
  { key: "goldRate", label: "Oro / s" },
  { key: "foodRate", label: "Comida / s" },
  { key: "infantry", label: "Infantería (costes)" },
  { key: "popGrowth", label: "Crecimiento población" },
  { key: "popConsumption", label: "Eficiencia comida (pob.)" },
];

const BUDGET = 3;

export function DevPointsAllocator({
  value,
  onChange,
}: {
  value: DevPointsAllocation;
  onChange: (d: DevPointsAllocation) => void;
}) {
  const spent = totalDevPoints(value);
  const remaining = BUDGET - spent;

  function inc(k: keyof DevPointsAllocation) {
    if (remaining <= 0) return;
    onChange({ ...value, [k]: value[k] + 1 });
  }
  function dec(k: keyof DevPointsAllocation) {
    if (value[k] <= 0) return;
    onChange({ ...value, [k]: value[k] - 1 });
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <p className="text-xs text-zinc-500">
        Reparte exactamente {BUDGET} puntos (cada uno suma +10% compuesto en su vía). Restantes:{" "}
        <span className={remaining === 0 ? "text-emerald-400" : "text-amber-400"}>{remaining}</span>
      </p>
      <ul className="flex flex-col gap-2">
        {LABELS.map(({ key, label }) => (
          <li
            key={key}
            className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-2"
          >
            <span className="text-sm text-zinc-300">{label}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => dec(key)}
                className="flex h-8 w-8 items-center justify-center rounded border border-white/20 text-zinc-300 hover:bg-white/10"
                aria-label={`Menos ${label}`}
              >
                −
              </button>
              <span className="w-6 text-center tabular-nums text-sm text-white">{value[key]}</span>
              <button
                type="button"
                onClick={() => inc(key)}
                disabled={remaining <= 0}
                className="flex h-8 w-8 items-center justify-center rounded border border-white/20 text-zinc-300 hover:bg-white/10 disabled:opacity-40"
                aria-label={`Más ${label}`}
              >
                +
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
