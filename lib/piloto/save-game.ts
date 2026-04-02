import { z } from "zod";
import type { Building, GameState } from "./types";

export const PILOTO_SAVE_STORAGE_KEY = "oslyn-piloto-save";

/** Única versión de formato de guardado (sin migraciones legacy). */
export const SAVE_VERSION = 1;

const FlagLayoutSchema = z.enum([
  "stripes-h",
  "stripes-v",
  "stripes-diag-ltr",
  "stripes-diag-rtl",
  "quarters",
  "cross",
  "saltire",
  "border",
  "rings",
]);

const GameSetupSchema = z.object({
  nationName: z.string(),
  flag: z.object({
    colors: z.array(z.string()),
    layout: FlagLayoutSchema,
  }),
  devPoints: z.object({
    goldRate: z.number(),
    foodRate: z.number(),
    infantry: z.number(),
    popGrowth: z.number(),
    popConsumption: z.number(),
  }),
});

const BuildingSchema = z.object({
  id: z.string(),
  type: z.enum(["base", "farm", "mine", "barracks"]),
  x: z.number(),
  y: z.number(),
  level: z.number(),
  pendingUpgrade: z
    .object({
      targetLevel: z.number(),
      endsAtMs: z.number(),
      startedAtMs: z.number().optional(),
    })
    .nullable(),
  pendingBuild: z
    .object({
      endsAtMs: z.number(),
      startedAtMs: z.number().optional(),
    })
    .nullable(),
});

const UnitMovementSchema = z.object({
  path: z.array(z.object({ x: z.number(), y: z.number() })),
  pathIndex: z.number(),
  stepProgressSec: z.number(),
});

const UnitSchema = z.object({
  id: z.string(),
  x: z.number(),
  y: z.number(),
  barracksLevel: z.number(),
  unitMovement: UnitMovementSchema.nullable().optional(),
});

const ActiveNationModifierSchema = z.object({
  id: z.string(),
  defId: z.string(),
  startedAtMs: z.number(),
  endsAtMs: z.number(),
  mults: z.object({
    goldIncome: z.number().optional(),
    foodGrossIncome: z.number().optional(),
  }),
  scope: z.enum(["GLOBAL", "NATION", "BUILDING_TYPE"]).optional(),
  targetBuildingType: z.enum(["base", "farm", "mine", "barracks"]).optional(),
  iconKey: z.string().nullable().optional(),
});

const FamineDrainSchema = z.object({
  elapsedSec: z.number(),
});

const GameStateSchema = z.object({
  setup: GameSetupSchema,
  gold: z.number(),
  food: z.number(),
  population: z.number(),
  buildings: z.array(BuildingSchema),
  units: z.array(UnitSchema),
  nextBuildingId: z.number(),
  nextUnitId: z.number(),
  nextNationModifierId: z.number(),
  lastTickMs: z.number(),
  activeNationModifiers: z.array(ActiveNationModifierSchema),
  firedEventIds: z.array(z.string()),
  famineDrain: FamineDrainSchema.nullable().optional(),
});

const PersistedSchema = z.object({
  v: z.literal(SAVE_VERSION),
  state: GameStateSchema,
});

export function saveGameSnapshot(state: GameState): void {
  if (typeof window === "undefined") return;
  try {
    const payload = { v: SAVE_VERSION, state };
    localStorage.setItem(PILOTO_SAVE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* quota / modo privado */
  }
}

function normalizeBuildingFromSave(b: z.infer<typeof BuildingSchema>): Building {
  return {
    ...b,
    pendingBuild: b.pendingBuild
      ? {
          endsAtMs: b.pendingBuild.endsAtMs,
          startedAtMs:
            b.pendingBuild.startedAtMs ??
            Math.max(0, b.pendingBuild.endsAtMs - 60_000),
        }
      : null,
    pendingUpgrade: b.pendingUpgrade
      ? {
          targetLevel: b.pendingUpgrade.targetLevel,
          endsAtMs: b.pendingUpgrade.endsAtMs,
          startedAtMs:
            b.pendingUpgrade.startedAtMs ??
            Math.max(0, b.pendingUpgrade.endsAtMs - 60_000),
        }
      : null,
  };
}

function normalizeGameState(s: z.infer<typeof GameStateSchema>): GameState {
  return {
    ...s,
    famineDrain: s.famineDrain ?? null,
    buildings: s.buildings.map(normalizeBuildingFromSave),
  };
}

export function loadGameSnapshot(): GameState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PILOTO_SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    const r = PersistedSchema.safeParse(parsed);
    if (!r.success) return null;
    return normalizeGameState(r.data.state);
  } catch {
    return null;
  }
}

export function clearSavedGame(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(PILOTO_SAVE_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/** Indica si hay JSON guardado (no valida hasta cargar). */
export function hasSavedGameKey(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(PILOTO_SAVE_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}
