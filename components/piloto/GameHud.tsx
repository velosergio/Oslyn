"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";
import {
  SPECIALIZATION_ZONE_BONUS_PER_NEIGHBOR,
  getSpecializationZonePanelInfo,
  type SpecializationAffects,
} from "@/lib/piloto/bonuses";
import {
  formatSeconds,
  nextUpgradePreview,
  trainInfantryPreview,
} from "@/lib/piloto/cost-preview";
import { formatEventBody } from "@/lib/piloto/events/db-types";
import { getEventDef } from "@/lib/piloto/events/registry";
import {
  getBuildingEconomyDisplay,
  getDerivedRates,
  timerProgress,
} from "@/lib/piloto/simulation";
import type { Building, GameState, NationModifierKey } from "@/lib/piloto/types";
import { FlagMini } from "./FlagEditor";
import { buildingLabel } from "./piloto-map-styles";

function fmt(n: number, d = 0): string {
  if (d > 0) return n.toFixed(d);
  return Math.floor(n).toLocaleString("es");
}

function CostLine({
  gold,
  food,
  timeSec,
  population,
}: {
  gold: number;
  food: number;
  timeSec?: number;
  population?: number;
}) {
  return (
    <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
      <span className="text-amber-200/90">{gold} oro</span>
      {" · "}
      <span className="text-lime-200/90">{food} comida</span>
      {population !== undefined && (
        <>
          {" · "}
          <span className="text-sky-200/90">{population} pob.</span>
        </>
      )}
      {timeSec !== undefined && (
        <>
          {" · "}
          <span className="text-zinc-500">{formatSeconds(timeSec)}</span>
        </>
      )}
    </p>
  );
}

function WorkProgressBar({
  label,
  startedAtMs,
  endsAtMs,
}: {
  label: string;
  startedAtMs: number;
  endsAtMs: number;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [startedAtMs, endsAtMs]);
  const p = timerProgress(startedAtMs, endsAtMs, now);
  const pct = Math.round(p * 100);
  return (
    <div className="mt-2">
      <div className="mb-1 flex justify-between gap-2 text-[11px] text-zinc-400">
        <span>{label}</span>
        <span className="tabular-nums text-zinc-500">{pct}%</span>
      </div>
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-zinc-800/90"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={label}
      >
        <div
          className="h-full rounded-full bg-amber-400/90 transition-[width] duration-100 ease-linear"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function affectsSpanish(labels: SpecializationAffects[]): string {
  const map: Record<SpecializationAffects, string> = {
    gold: "producción de oro de este edificio",
    food: "producción de comida de este edificio",
    popGrowth: "crecimiento de población de la base",
  };
  return labels.map((k) => map[k]).join(", ");
}

function formatNationModifierMults(mults: Partial<Record<NationModifierKey, number>>): string {
  const parts: string[] = [];
  if (mults.goldIncome !== undefined) {
    const pct = Math.round((mults.goldIncome - 1) * 100);
    parts.push(`${pct >= 0 ? "+" : ""}${pct}% oro (ingresos)`);
  }
  if (mults.foodGrossIncome !== undefined) {
    const pct = Math.round((mults.foodGrossIncome - 1) * 100);
    parts.push(`${pct >= 0 ? "+" : ""}${pct}% comida (ingresos brutos)`);
  }
  return parts.length ? parts.join(" · ") : "Efectos definidos en datos";
}

function NationBonusesPanel({ state }: { state: GameState }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 400);
    return () => window.clearInterval(id);
  }, []);

  const active = state.activeNationModifiers.filter((m) => m.endsAtMs > now);

  return (
    <div className="rounded-lg border border-white/10 bg-black/40 p-3">
      <p className="mb-1.5 text-[10px] font-medium uppercase tracking-wide text-zinc-500">
        Bonificaciones por eventos
      </p>
      {active.length === 0 ? (
        <p className="text-xs leading-relaxed text-zinc-500">
          No hay efectos nacionales activos. Algunos eventos (como las{" "}
          <span className="text-zinc-400">Fiestas de la Fundación</span>) aplican bonos temporales al
          oro y la comida mientras duren.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {active.map((m) => {
            const def = getEventDef(m.defId);
            const remainSec = Math.max(0, Math.ceil((m.endsAtMs - now) / 1000));
            const icon = m.iconKey ?? def?.iconKey;
            return (
              <li
                key={m.id}
                className="rounded-lg border border-violet-500/30 bg-violet-950/20 p-2.5 text-left"
              >
                <p className="flex items-center gap-2 text-xs font-semibold text-violet-100">
                  {icon &&
                    (icon.startsWith("/") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={icon} alt="" className="h-5 w-5 shrink-0 object-contain" />
                    ) : (
                      <span className="text-base leading-none" aria-hidden>
                        {icon}
                      </span>
                    ))}
                  <span>{def?.title ?? "Modificador nacional"}</span>
                </p>
                <p className="mt-1 text-[11px] font-medium leading-snug text-lime-200/85">
                  {def?.effectsSummary ?? formatNationModifierMults(m.mults)}
                </p>
                {def && (
                  <p className="mt-2 text-[11px] leading-relaxed text-zinc-400">
                    {formatEventBody(def.bodyTemplate, state.setup.nationName)}
                  </p>
                )}
                {!def && (
                  <p className="mt-2 text-[11px] text-zinc-500">{formatNationModifierMults(m.mults)}</p>
                )}
                <p className="mt-1.5 text-[10px] text-zinc-500">
                  Tiempo restante: <span className="tabular-nums text-zinc-400">{formatSeconds(remainSec)}</span>
                </p>
                <WorkProgressBar
                  label="Progreso del efecto"
                  startedAtMs={m.startedAtMs}
                  endsAtMs={m.endsAtMs}
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function BuildingProductionSummary({ state, b }: { state: GameState; b: Building }) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 400);
    return () => window.clearInterval(id);
  }, []);
  const prod = getBuildingEconomyDisplay(state, b, nowMs);

  if (b.type === "barracks") {
    return (
      <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
        No genera oro ni comida; solo permite entrenar infantería.
      </p>
    );
  }

  if (!prod.producing) {
    let reason = "Sin producción en este momento.";
    if (b.pendingBuild) reason = "En construcción: aún no produce recursos.";
    else if (b.pendingUpgrade && b.type !== "base")
      reason = "En mejora: la producción de oro y comida está en pausa.";
    return <p className="mt-2 text-[11px] text-zinc-500">{reason}</p>;
  }

  const segments: { key: string; node: ReactNode }[] = [];
  if (prod.goldPerSec > 0)
    segments.push({
      key: "g",
      node: (
        <span className="text-amber-200/95">+{prod.goldPerSec.toFixed(2)} oro/s</span>
      ),
    });
  if (prod.foodPerSec > 0)
    segments.push({
      key: "f",
      node: (
        <span className="text-lime-200/95">+{prod.foodPerSec.toFixed(2)} comida/s</span>
      ),
    });
  if (prod.popGrowthPerSec > 0)
    segments.push({
      key: "p",
      node: (
        <span className="text-sky-200/95">+{prod.popGrowthPerSec.toFixed(1)} pob./s</span>
      ),
    });

  return (
    <div className="mt-2 rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-2">
      <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">
        Producción actual
      </p>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-zinc-300">
        {segments.map((s, i) => (
          <Fragment key={s.key}>
            {i > 0 && <span className="text-zinc-600" aria-hidden>·</span>}
            {s.node}
          </Fragment>
        ))}
      </p>
      {prod.resourceEffectiveLevel != null &&
        prod.resourceBuiltLevel != null &&
        prod.resourceEffectiveLevel < prod.resourceBuiltLevel && (
          <p className="mt-1.5 text-[10px] leading-snug text-amber-200/85">
            Nivel efectivo {prod.resourceEffectiveLevel} por población (construido nv.{" "}
            {prod.resourceBuiltLevel}).
          </p>
        )}
    </div>
  );
}

function SpecializationZoneBuildingCard({ state, b }: { state: GameState; b: Building }) {
  const info = getSpecializationZonePanelInfo(state, b);
  if (!info) return null;

  return (
    <div className="mt-3 rounded-lg border border-emerald-500/35 bg-emerald-950/20 p-3">
      <p className="text-xs font-semibold text-emerald-100">Zona de especialización (vecindad)</p>
      <p className="mt-2 text-[11px] leading-relaxed text-zinc-300">
        Este edificio linda con{" "}
        <strong className="text-zinc-100">{info.neighborCount}</strong>{" "}
        {info.neighborCount === 1 ? "vecino" : "vecinos"} operativo
        {info.neighborCount === 1 ? "" : "s"} del <strong>mismo tipo</strong> en cruz (N/S/E/O). La
        producción aplicable se multiplica por{" "}
        <strong className="text-emerald-200/95">×{info.multiplier.toFixed(2)}</strong>, es decir un bonus
        acumulado de <strong>+{info.bonusPercentAdditive.toFixed(0)}%</strong> frente a no tener esos
        vecinos.
      </p>
      <p className="mt-2 text-[11px] text-zinc-400">
        <span className="text-zinc-500">En esta simulación afecta a: </span>
        {affectsSpanish(info.affects)}.
      </p>
      {info.productionPaused && (
        <p className="mt-2 rounded border border-amber-500/25 bg-amber-950/30 px-2 py-1.5 text-[11px] text-amber-100/95">
          Estás mejorando este edificio: no aporta producción hasta que termine la mejora. El
          multiplicador de vecindad volverá a aplicarse en cuanto vuelva a operar al máximo nivel.
        </p>
      )}
      <p className="mt-3 text-[10px] font-medium uppercase tracking-wide text-zinc-500">
        Vecinos que cuentan para el bono
      </p>
      <ul className="mt-1.5 space-y-1 text-[11px] text-zinc-300">
        {info.neighbors.map((row) => (
          <li key={`${row.directionLabel}-${row.level}`} className="flex gap-2">
            <span className="w-14 shrink-0 text-zinc-500">{row.directionLabel}</span>
            <span>
              {row.typeLabel} <span className="text-zinc-500">nv. {row.level}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[10px] leading-relaxed text-zinc-500">
        Regla: +{SPECIALIZATION_ZONE_BONUS_PER_NEIGHBOR * 100}% por cada uno de esos vecinos (máx. 4).
        Solo cuentan celdas ortogonales; diagonales no aplican.
      </p>
    </div>
  );
}

export function GameHud({ state }: { state: GameState | null }) {
  const [nowMs, setNowMs] = useState<number | null>(null);
  useEffect(() => {
    if (!state) return;
    const tick = () => setNowMs(Date.now());
    const id = window.setInterval(tick, 400);
    queueMicrotask(tick);
    return () => window.clearInterval(id);
  }, [state]);
  if (!state) return null;
  const r = getDerivedRates(state, nowMs ?? state.lastTickMs);
  const infantry = state.units.length;
  return (
    <header className="sticky top-0 z-20 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/10 bg-black/50 px-4 py-2 text-xs text-zinc-300 backdrop-blur-sm">
      <div className="flex items-center gap-2">
        <FlagMini flag={state.setup.flag} />
        <span className="font-medium text-white">{state.setup.nationName}</span>
      </div>
      <span className="tabular-nums">
        Oro <strong className="text-amber-200">{fmt(state.gold)}</strong>{" "}
        <span className="text-zinc-500">({r.goldPerSec >= 0 ? "+" : ""}{r.goldPerSec.toFixed(2)}/s)</span>
      </span>
      <span className="tabular-nums">
        Comida <strong className="text-lime-200">{fmt(state.food)}</strong>{" "}
        <span className="text-zinc-500">({r.foodPerSec >= 0 ? "+" : ""}{r.foodPerSec.toFixed(2)}/s)</span>
      </span>
      <span className="tabular-nums">
        Pob. <strong className="text-sky-200">{fmt(state.population)}</strong>{" "}
        <span className="text-zinc-500">({r.popGrowthPerSec >= 0 ? "+" : ""}{r.popGrowthPerSec.toFixed(1)}/s)</span>
      </span>
      <span className="tabular-nums">
        Infantería <strong className="text-violet-200">{infantry}</strong>
      </span>
    </header>
  );
}

export function BuildingPanel({
  state,
  buildingId,
  onUpgrade,
  onTrain,
}: {
  state: GameState;
  buildingId: string | null;
  onUpgrade: (id: string) => void;
  onTrain: (barracksId: string) => void;
}) {
  if (!buildingId) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-xs leading-relaxed text-zinc-500">
          Clic en un edificio para ver datos, mejoras y{" "}
          <span className="text-zinc-400">bonos de vecindad</span> si los hay. Clic en vacío con
          unidades seleccionadas para mover.
        </p>
        <NationBonusesPanel state={state} />
      </div>
    );
  }
  const b = state.buildings.find((x) => x.id === buildingId);
  if (!b) return null;

  const busy = b.pendingBuild !== null || b.pendingUpgrade !== null;

  const upgrade =
    !busy && b.level < 5 ? nextUpgradePreview(b.type, b.level) : null;
  const train =
    !busy && b.type === "barracks"
      ? trainInfantryPreview(state.setup.devPoints, b.level)
      : null;

  return (
    <div className="rounded-lg border border-white/10 bg-black/40 p-3 text-sm text-zinc-200">
      <p className="font-medium text-white">
        {buildingLabel(b.type)} <span className="text-zinc-500">nv. {b.level}</span>
      </p>
      <BuildingProductionSummary state={state} b={b} />
      {b.pendingBuild !== null && (
        <WorkProgressBar
          label="Construcción"
          startedAtMs={b.pendingBuild.startedAtMs}
          endsAtMs={b.pendingBuild.endsAtMs}
        />
      )}
      {b.pendingUpgrade !== null && (
        <WorkProgressBar
          label={`Mejora a nv. ${b.pendingUpgrade.targetLevel}`}
          startedAtMs={b.pendingUpgrade.startedAtMs}
          endsAtMs={b.pendingUpgrade.endsAtMs}
        />
      )}
      {b.type !== "base" && b.level < 5 && !busy && upgrade && (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => onUpgrade(b.id)}
            className="w-full rounded border border-white/20 py-1.5 text-xs hover:bg-white/10"
          >
            Subir a nv. {upgrade.targetLevel}
          </button>
          <CostLine gold={upgrade.gold} food={upgrade.food} timeSec={upgrade.timeSec} />
        </div>
      )}
      {b.type === "base" && b.level < 5 && !busy && upgrade && (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => onUpgrade(b.id)}
            className="w-full rounded border border-white/20 py-1.5 text-xs hover:bg-white/10"
          >
            Mejorar Base (nv. {upgrade.targetLevel})
          </button>
          <CostLine gold={upgrade.gold} food={upgrade.food} timeSec={upgrade.timeSec} />
        </div>
      )}
      {b.type === "barracks" && !b.pendingBuild && !b.pendingUpgrade && train && (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => onTrain(b.id)}
            className="w-full rounded border border-violet-500/40 bg-violet-950/40 py-1.5 text-xs text-violet-100 hover:bg-violet-900/40"
          >
            Entrenar 1 infantería (nv. {b.level})
          </button>
          <CostLine
            gold={train.gold}
            food={train.food}
            population={train.population}
          />
        </div>
      )}
      <SpecializationZoneBuildingCard state={state} b={b} />
    </div>
  );
}
