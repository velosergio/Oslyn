"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useReducer, useRef, useState } from "react";
import { formatSeconds, initialBuildPreview } from "@/lib/piloto/cost-preview";
import { totalDevPoints } from "@/lib/piloto/dev-points";
import { fireEventByDef, type EventPresentation } from "@/lib/piloto/events/engine";
import { pilotoGameEventsListSchema } from "@/lib/piloto/events/event-zod";
import { setPilotoEventDefinitions } from "@/lib/piloto/events/registry";
import {
  clearSavedGame,
  hasSavedGameKey,
  loadGameSnapshot,
  saveGameSnapshot,
} from "@/lib/piloto/save-game";
import type { GameSetup } from "@/lib/piloto/types";
import {
  createInitialState,
  extendPendingDeadlines,
  getNominalNewBuildingProduction,
  tickSimulation,
  tryMoveUnits,
  tryPlaceBuilding,
  tryTrainInfantry,
  tryUpgradeBuilding,
} from "@/lib/piloto/simulation";
import { randomNationName } from "@/lib/piloto/random-nation-name";
import { DEFAULT_DEV_POINTS, DevPointsAllocator } from "./DevPointsAllocator";
import { EventModal } from "./EventModal";
import { FlagEditor, randomFlag } from "./FlagEditor";
import { BuildingPanel, GameHud } from "./GameHud";
import {
  PilotoGameCanvas,
  type BuildPlacementMode,
  type CellBounds,
} from "./PilotoGameCanvas";
import { PilotoToast, type PilotoToastPayload } from "./PilotoToast";

const GRID_STORAGE = "oslyn-piloto-show-grid";

function mapPlacementFailure(reason: string): string {
  switch (reason) {
    case "Oro insuficiente.":
      return "No alcanza el oro para construir este edificio.";
    case "Comida insuficiente.":
      return "No alcanza la comida para construir este edificio.";
    case "Celda ocupada.":
      return "Esa celda ya tiene un edificio.";
    case "Fuera del mapa.":
      return "No puedes construir fuera del mapa.";
    default:
      return reason;
  }
}

export function PilotoClient() {
  const [phase, setPhase] = useState<"setup" | "game">("setup");
  const [nationName, setNationName] = useState("Mi nación");
  const [flag, setFlag] = useState(() => randomFlag());
  const [devPoints, setDevPoints] = useState(DEFAULT_DEV_POINTS);

  const gameRef = useRef<ReturnType<typeof createInitialState> | null>(null);
  const [game, setGame] = useState<ReturnType<typeof createInitialState> | null>(null);
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const [tickHud, setTickHud] = useState(0);

  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([]);
  const [buildMode, setBuildMode] = useState<BuildPlacementMode>(null);
  const [showGrid, setShowGrid] = useState(() => {
    if (typeof window === "undefined") return true;
    try {
      const v = localStorage.getItem(GRID_STORAGE);
      if (v === "0") return false;
      if (v === "1") return true;
    } catch {
      /* ignore */
    }
    return true;
  });
  const [toast, setToast] = useState<PilotoToastPayload | null>(null);
  const [setupToast, setSetupToast] = useState<string | null>(null);
  const [canResume, setCanResume] = useState(false);
  const [gameMenuOpen, setGameMenuOpen] = useState(false);
  const [presentationQueue, setPresentationQueue] = useState<EventPresentation[]>([]);
  const pauseTitleId = useId();
  const nationInputId = useId();

  const selectedUnitIdsRef = useRef(selectedUnitIds);
  const buildModeRef = useRef(buildMode);
  const gameMenuOpenRef = useRef(false);
  const presentationOpenRef = useRef(false);
  const pauseStartedAtRef = useRef<number | null>(null);

  useEffect(() => {
    gameMenuOpenRef.current = gameMenuOpen;
  }, [gameMenuOpen]);

  useEffect(() => {
    presentationOpenRef.current = presentationQueue.length > 0;
  }, [presentationQueue.length]);

  const presentationPauseStartedAtRef = useRef<number | null>(null);
  useEffect(() => {
    if (presentationQueue.length > 0) {
      if (presentationPauseStartedAtRef.current === null) {
        presentationPauseStartedAtRef.current = Date.now();
      }
      return;
    }
    const started = presentationPauseStartedAtRef.current;
    presentationPauseStartedAtRef.current = null;
    if (started === null || phase !== "game") return;
    const g = gameRef.current;
    if (!g) return;
    const d = Date.now() - started;
    if (d > 0) {
      extendPendingDeadlines(g, d);
      bump();
    }
  }, [presentationQueue.length, phase]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/piloto/events");
        if (!res.ok) return;
        const data: unknown = await res.json();
        const parsed = pilotoGameEventsListSchema.safeParse(data);
        if (parsed.success && !cancelled) setPilotoEventDefinitions(parsed.data);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (gameMenuOpen) {
      pauseStartedAtRef.current = Date.now();
      return;
    }
    const started = pauseStartedAtRef.current;
    pauseStartedAtRef.current = null;
    if (started === null || phase !== "game") return;
    const g = gameRef.current;
    if (!g) return;
    const d = Date.now() - started;
    if (d > 0) {
      extendPendingDeadlines(g, d);
      bump();
    }
  }, [gameMenuOpen, phase]);

  const refreshResumeAvailability = useCallback(() => {
    setCanResume(loadGameSnapshot() !== null);
  }, []);

  useEffect(() => {
    queueMicrotask(refreshResumeAvailability);
  }, [refreshResumeAvailability]);

  useEffect(() => {
    selectedUnitIdsRef.current = selectedUnitIds;
    buildModeRef.current = buildMode;
  });

  const clearGameSelection = useCallback(() => {
    setSelectedBuildingId(null);
    setSelectedUnitIds([]);
    bump();
  }, []);

  const cancelBuildMode = useCallback(() => {
    setBuildMode(null);
    setToast(null);
    bump();
  }, []);

  useEffect(() => {
    if (phase !== "game") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (presentationQueue.length > 0) {
        setPresentationQueue((q) => q.slice(1));
        return;
      }
      if (gameMenuOpen) {
        setGameMenuOpen(false);
        return;
      }
      clearGameSelection();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, clearGameSelection, gameMenuOpen, presentationQueue.length]);

  const persistGrid = (v: boolean) => {
    setShowGrid(v);
    try {
      localStorage.setItem(GRID_STORAGE, v ? "1" : "0");
    } catch {
      /* ignore */
    }
  };

  const startGame = async () => {
    const n = nationName.trim();
    if (!n) {
      setSetupToast("Escribe un nombre para la nación.");
      return;
    }
    if (totalDevPoints(devPoints) !== 3) {
      setSetupToast("Reparte exactamente 3 puntos de desarrollo.");
      return;
    }
    const setup: GameSetup = { nationName: n, flag, devPoints };
    try {
      const res = await fetch("/api/piloto/events");
      if (!res.ok) {
        setSetupToast("No se pudieron cargar los eventos. Revisa la sesión.");
        return;
      }
      const data: unknown = await res.json();
      const parsed = pilotoGameEventsListSchema.safeParse(data);
      if (!parsed.success) {
        setSetupToast("Los datos de eventos no son válidos.");
        return;
      }
      setPilotoEventDefinitions(parsed.data);
      const starters = [...parsed.data]
        .filter((e) => e.trigger === "ON_NEW_GAME" && e.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug));
      const t = Date.now();
      const initial = createInitialState(setup, t);
      const queue: EventPresentation[] = [];
      for (const dto of starters) {
        if (Math.random() * 100 >= dto.startProbability) continue;
        const fired = fireEventByDef(initial, dto, t);
        if (fired.ok) queue.push(fired.presentation);
      }
      gameRef.current = initial;
      setGame(initial);
      saveGameSnapshot(initial);
      setPresentationQueue(queue);
      setPhase("game");
      setSelectedBuildingId(null);
      setSelectedUnitIds([]);
      setBuildMode(null);
      setToast(null);
      setSetupToast(null);
      setGameMenuOpen(false);
      setCanResume(true);
      bump();
    } catch {
      setSetupToast("Error de red al cargar eventos.");
    }
  };

  const continueGame = useCallback(() => {
    const saved = loadGameSnapshot();
    if (!saved) {
      setSetupToast("No hay una partida guardada válida.");
      queueMicrotask(refreshResumeAvailability);
      return;
    }
    setNationName(saved.setup.nationName);
    setFlag(saved.setup.flag);
    setDevPoints(saved.setup.devPoints);
    gameRef.current = saved;
    setGame(saved);
    setPresentationQueue([]);
    setPhase("game");
    setSelectedBuildingId(null);
    setSelectedUnitIds([]);
    setBuildMode(null);
    setToast(null);
    setSetupToast(null);
    setGameMenuOpen(false);
    bump();
  }, [refreshResumeAvailability]);

  const discardSavedGame = useCallback(() => {
    clearSavedGame();
    queueMicrotask(refreshResumeAvailability);
    setSetupToast(null);
  }, [refreshResumeAvailability]);

  useEffect(() => {
    if (phase !== "game") return;
    let last = performance.now();
    let acc = 0;
    let rid = 0;
    const loop = (t: number) => {
      const g = gameRef.current;
      if (gameMenuOpenRef.current || presentationOpenRef.current) {
        last = t;
      } else {
        const dt = Math.min(0.25, (t - last) / 1000);
        last = t;
        if (g) tickSimulation(g, Date.now(), dt);
        acc += dt;
        if (acc >= 0.25) {
          acc = 0;
          const snap = gameRef.current;
          if (snap) saveGameSnapshot(snap);
          setTickHud((x) => x + 1);
        }
      }
      rid = requestAnimationFrame(loop);
    };
    rid = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rid);
  }, [phase]);

  useEffect(() => {
    if (phase !== "game") return;
    const flush = () => {
      if (gameRef.current) saveGameSnapshot(gameRef.current);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("beforeunload", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("beforeunload", flush);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [phase]);

  const onCellPointerUp = useCallback((cx: number, cy: number, meta: { shiftKey: boolean }) => {
    const g = gameRef.current;
    if (!g) return;
    const mode = buildModeRef.current;
    if (mode) {
      const r = tryPlaceBuilding(g, Date.now(), mode, cx, cy);
      if (r.ok) {
        setBuildMode(null);
        setToast(null);
      } else {
        const isResource =
          r.reason === "Oro insuficiente." || r.reason === "Comida insuficiente.";
        setToast({
          message: mapPlacementFailure(r.reason),
          variant: isResource ? "error" : "default",
        });
      }
      bump();
      return;
    }

    const unitsHere = g.units.filter((u) => u.x === cx && u.y === cy);
    if (unitsHere.length) {
      if (meta.shiftKey) {
        setSelectedUnitIds((prev) => [
          ...new Set([...prev, ...unitsHere.map((u) => u.id)]),
        ]);
      } else {
        setSelectedUnitIds(unitsHere.map((u) => u.id));
      }
      setSelectedBuildingId(null);
      bump();
      return;
    }

    const b = g.buildings.find((x) => x.x === cx && x.y === cy);
    if (b) {
      setSelectedBuildingId(b.id);
      setSelectedUnitIds([]);
      bump();
      return;
    }

    setSelectedUnitIds([]);
    setSelectedBuildingId(null);
    setToast(null);
    bump();
  }, []);

  const onMoveOrder = useCallback((cx: number, cy: number) => {
    const g = gameRef.current;
    if (!g) return;
    const ids = selectedUnitIdsRef.current;
    if (ids.length === 0) return;
    const r = tryMoveUnits(g, [...ids], cx, cy);
    if (r.ok) setToast(null);
    else setToast({ message: r.reason, variant: "default" });
    bump();
  }, []);

  const onUnitsInRectSelect = useCallback(
    (bounds: CellBounds, meta: { shiftKey: boolean }) => {
      const g = gameRef.current;
      if (!g) return;
      const picked = g.units
        .filter(
          (u) =>
            u.x >= bounds.minCx &&
            u.x <= bounds.maxCx &&
            u.y >= bounds.minCy &&
            u.y <= bounds.maxCy,
        )
        .map((u) => u.id);
      if (meta.shiftKey) {
        setSelectedUnitIds((prev) => [...new Set([...prev, ...picked])]);
      } else {
        setSelectedUnitIds(picked);
      }
      setSelectedBuildingId(null);
      setToast(null);
      bump();
    },
    [],
  );

  const onBuildZone = useCallback((bounds: CellBounds) => {
    const g = gameRef.current;
    if (!g) return;
    const mode = buildModeRef.current;
    if (!mode) return;

    const now = Date.now();
    let placed = 0;
    let firstFail: string | null = null;
    const total =
      (bounds.maxCx - bounds.minCx + 1) * (bounds.maxCy - bounds.minCy + 1);

    for (let cy = bounds.minCy; cy <= bounds.maxCy; cy++) {
      for (let cx = bounds.minCx; cx <= bounds.maxCx; cx++) {
        const r = tryPlaceBuilding(g, now, mode, cx, cy);
        if (r.ok) placed++;
        else if (!firstFail) firstFail = r.reason;
      }
    }

    if (placed > 0) saveGameSnapshot(g);

    if (placed === total) {
      setToast(null);
    } else if (placed > 0) {
      setToast({
        message: `Colocados ${placed} de ${total} edificios. Otras celdas estaban ocupadas o faltaron recursos.`,
        variant: "default",
      });
    } else {
      setToast({
        message: mapPlacementFailure(firstFail ?? "No se pudo construir."),
        variant:
          firstFail === "Oro insuficiente." || firstFail === "Comida insuficiente."
            ? "error"
            : "default",
      });
    }
    bump();
  }, []);

  const handleUpgrade = (id: string) => {
    const g = gameRef.current;
    if (!g) return;
    const r = tryUpgradeBuilding(g, Date.now(), id);
    if (!r.ok) setToast({ message: r.reason, variant: "default" });
    else setToast(null);
    bump();
  };

  const handleTrain = (id: string) => {
    const g = gameRef.current;
    if (!g) return;
    const r = tryTrainInfantry(g, id);
    if (!r.ok) setToast({ message: r.reason, variant: "default" });
    else setToast(null);
    bump();
  };

  if (phase === "setup") {
    return (
      <div className="relative flex min-h-dvh flex-col bg-[#0a0a0a] text-white">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-10">
          <h1 className="text-2xl font-semibold tracking-tight">Piloto — nueva partida</h1>
          <label className="flex flex-col gap-1 text-sm text-zinc-400" htmlFor={nationInputId}>
            Nación
            <div className="relative">
              <input
                id={nationInputId}
                value={nationName}
                onChange={(e) => setNationName(e.target.value)}
                className="w-full rounded-lg border border-white/20 bg-zinc-900 py-2 pl-3 pr-12 text-white"
              />
              <button
                type="button"
                onClick={() => setNationName(randomNationName())}
                className="absolute right-1 top-1/2 flex h-8 w-9 -translate-y-1/2 items-center justify-center rounded-md border border-white/15 bg-zinc-800 text-base leading-none text-zinc-200 hover:bg-zinc-700 hover:text-white"
                aria-label="Aleatorizar nombre de la nación"
                title="Aleatorizar nombre"
              >
                <span aria-hidden>🎲</span>
              </button>
            </div>
          </label>
          <div>
            <p className="mb-2 text-sm text-zinc-400">Bandera</p>
            <FlagEditor value={flag} onChange={setFlag} />
          </div>
          <div>
            <p className="mb-2 text-sm text-zinc-400">Puntos de desarrollo</p>
            <DevPointsAllocator value={devPoints} onChange={setDevPoints} />
          </div>
          <PilotoToast
            toast={setupToast ? { message: setupToast, variant: "error" } : null}
            onDismiss={() => setSetupToast(null)}
          />
          {canResume && (
            <button
              type="button"
              onClick={continueGame}
              className="rounded-lg border border-white/25 bg-white/10 py-2.5 text-sm font-medium text-white hover:bg-white/15"
            >
              Continuar partida
            </button>
          )}
          <button
            type="button"
            onClick={startGame}
            className="rounded-lg bg-white py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-100"
          >
            {hasSavedGameKey() ? "Nueva partida" : "Comenzar"}
          </button>
          {canResume && (
            <button
              type="button"
              onClick={discardSavedGame}
              className="text-center text-xs text-zinc-500 underline decoration-white/20 hover:text-zinc-400"
            >
              Borrar partida guardada
            </button>
          )}
          <Link
            href="/menu"
            className="text-center text-sm text-zinc-500 underline decoration-white/20 hover:text-zinc-300"
          >
            Volver al menú
          </Link>
        </div>
      </div>
    );
  }

  void tickHud;

  return (
    <div className="relative flex min-h-dvh flex-col bg-[#0a0a0a] text-white">
      <GameHud state={game} />
      <PilotoToast toast={toast} onDismiss={() => setToast(null)} />
      <div className="flex flex-1 flex-col gap-3 p-3 lg:flex-row">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <PilotoGameCanvas
            gameRef={gameRef}
            showGrid={showGrid}
            buildMode={buildMode}
            selectedUnitIds={selectedUnitIds}
            onCellPointerUp={(cx, cy, m) => {
              if (m.button !== 0) return;
              onCellPointerUp(cx, cy, { shiftKey: m.shiftKey });
            }}
            onMoveOrder={onMoveOrder}
            onUnitsInRectSelect={onUnitsInRectSelect}
            onBuildZone={onBuildZone}
          />
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
            <span>
              Rueda: zoom · Clic medio o derecho: arrastrar mapa · clic derecho corto: mover
              selección · arrastrar izquierdo: caja (tropas / zona de construcción) ·{" "}
              <kbd className="rounded bg-white/10 px-1">Esc</kbd>: quitar selección
            </span>
            <label className="ml-auto flex cursor-pointer items-center gap-2 text-zinc-400">
              <input
                type="checkbox"
                checked={showGrid}
                onChange={(e) => persistGrid(e.target.checked)}
                className="rounded border-white/30"
              />
              Cuadrícula
            </label>
          </div>
        </div>
        <aside className="flex w-full shrink-0 flex-col gap-3 self-stretch lg:w-64">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto">
          <div className="rounded-lg border border-white/10 bg-black/40 p-3">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500">
              Construir
            </p>
            <div className="flex flex-col gap-2">
              {(
                [
                  ["farm", "Granja", "farm"] as const,
                  ["mine", "Mina", "mine"] as const,
                  ["barracks", "Cuartel", "barracks"] as const,
                ] as const
              ).map(([key, label, mode]) => {
                const preview = initialBuildPreview(mode);
                const nominal =
                  game != null
                    ? getNominalNewBuildingProduction(game, mode, Date.now())
                    : null;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      if (buildMode === mode) {
                        setBuildMode(null);
                        setToast(null);
                        bump();
                        return;
                      }
                      const g = gameRef.current;
                      if (g) {
                        if (g.gold < preview.gold) {
                          setToast({
                            message:
                              "No alcanza el oro para construir este edificio.",
                            variant: "error",
                          });
                          bump();
                          return;
                        }
                        if (g.food < preview.food) {
                          setToast({
                            message:
                              "No alcanza la comida para construir este edificio.",
                            variant: "error",
                          });
                          bump();
                          return;
                        }
                      }
                      setBuildMode(mode);
                      setToast(null);
                      bump();
                    }}
                    className={`rounded border px-2 py-2 text-left text-xs ${
                      buildMode === mode
                        ? "border-white/40 bg-white/15"
                        : "border-white/15 hover:bg-white/5"
                    }`}
                  >
                    <span className="font-medium text-zinc-200">{label}</span>
                    <span className="mt-0.5 block text-[10px] leading-snug text-zinc-500">
                      <span className="text-amber-200/80">{preview.gold} oro</span>
                      {" · "}
                      <span className="text-lime-200/80">{preview.food} comida</span>
                      {" · "}
                      {formatSeconds(preview.timeSec)}
                    </span>
                    {nominal === null ? (
                      <span className="mt-0.5 block text-[10px] leading-snug text-zinc-500">
                        No genera oro ni comida.
                      </span>
                    ) : (
                      <span className="mt-0.5 block text-[10px] leading-snug text-zinc-400">
                        Producción en nv. 1 (sin vecinos):{" "}
                        {nominal.goldPerSec > 0 && (
                          <span className="text-amber-200/85">
                            +{nominal.goldPerSec.toFixed(2)} oro/s
                          </span>
                        )}
                        {nominal.goldPerSec > 0 && nominal.foodPerSec > 0 && (
                          <span className="text-zinc-600"> · </span>
                        )}
                        {nominal.foodPerSec > 0 && (
                          <span className="text-lime-200/85">
                            +{nominal.foodPerSec.toFixed(2)} comida/s
                          </span>
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {buildMode && (
              <div className="mt-2 flex items-start gap-2 rounded border border-amber-500/20 bg-amber-950/20 px-2 py-2">
                <p className="min-w-0 flex-1 text-xs text-amber-200/90">
                  Modo colocación: clic en una celda vacía o arrastra un rectángulo para rellenar la
                  zona. <kbd className="rounded bg-black/40 px-1">Esc</kbd> quita selección.
                </p>
                <button
                  type="button"
                  onClick={cancelBuildMode}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-white/20 text-lg leading-none text-zinc-300 hover:bg-white/10"
                  aria-label="Cancelar modo construcción"
                  title="Cancelar construcción"
                >
                  ×
                </button>
              </div>
            )}
          </div>
          {game && (
            <BuildingPanel
              state={game}
              buildingId={selectedBuildingId}
              onUpgrade={handleUpgrade}
              onTrain={handleTrain}
            />
          )}
          </div>
          <button
            type="button"
            onClick={() => setGameMenuOpen(true)}
            className="rounded-lg border border-white/15 py-2 text-center text-xs text-zinc-400 hover:bg-white/5"
          >
            Menú
          </button>
        </aside>
      </div>

      <EventModal
        open={presentationQueue.length > 0}
        presentation={presentationQueue[0] ?? null}
        onClose={() => setPresentationQueue((q) => q.slice(1))}
      />

      {gameMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
          role="presentation"
          onClick={() => setGameMenuOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={pauseTitleId}
            className="w-full max-w-sm rounded-xl border border-white/15 bg-zinc-900 p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id={pauseTitleId} className="text-lg font-semibold text-white">
              Menú de partida
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              La partida sigue en curso. Puedes continuar o salir al menú principal.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setGameMenuOpen(false)}
                className="rounded-lg bg-white py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-100"
              >
                Continuar
              </button>
              <Link
                href="/menu"
                className="rounded-lg border border-white/20 py-2.5 text-center text-sm text-zinc-300 hover:bg-white/5"
              >
                Ir al menú principal
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
