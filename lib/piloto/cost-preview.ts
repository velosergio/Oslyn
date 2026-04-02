import {
  BARRACKS_INITIAL_COST,
  BARRACKS_T_REF,
  BARRACKS_UPGRADE_COST,
  BASE_T_REF,
  BASE_UPGRADE_COST,
  FARM_INITIAL_COST,
  FARM_T_REF,
  FARM_UPGRADE_COST,
  INFANTRY_BY_BARRACKS_LEVEL,
  MINE_INITIAL_COST,
  MINE_T_REF,
  MINE_UPGRADE_COST,
  upgradeDurationSec,
} from "./constants";
import { devMults } from "./dev-points";
import type { BuildingType, DevPointsAllocation } from "./types";

function tRefForType(type: BuildingType): number {
  switch (type) {
    case "base":
      return BASE_T_REF;
    case "farm":
      return FARM_T_REF;
    case "mine":
      return MINE_T_REF;
    case "barracks":
      return BARRACKS_T_REF;
  }
}

/** Siguiente mejora desde `level` actual (max 5). */
export function nextUpgradePreview(
  type: BuildingType,
  level: number,
):
  | {
      gold: number;
      food: number;
      timeSec: number;
      targetLevel: number;
    }
  | null {
  if (level >= 5) return null;
  const target = level + 1;
  let cost: { gold: number; food: number } | undefined;
  switch (type) {
    case "base":
      cost = BASE_UPGRADE_COST[target];
      break;
    case "farm":
      cost = FARM_UPGRADE_COST[target];
      break;
    case "mine":
      cost = MINE_UPGRADE_COST[target];
      break;
    case "barracks":
      cost = BARRACKS_UPGRADE_COST[target];
      break;
  }
  if (!cost) return null;
  const tRef = tRefForType(type);
  return {
    ...cost,
    timeSec: upgradeDurationSec(tRef, target),
    targetLevel: target,
  };
}

export function initialBuildPreview(
  type: Exclude<BuildingType, "base">,
): { gold: number; food: number; timeSec: number } {
  const cost =
    type === "farm"
      ? FARM_INITIAL_COST
      : type === "mine"
        ? MINE_INITIAL_COST
        : BARRACKS_INITIAL_COST;
  const tRef = tRefForType(type);
  return {
    ...cost,
    timeSec: upgradeDurationSec(tRef, 2),
  };
}

/** Costes de entrenar 1 unidad (bono infantería aplicado). */
export function trainInfantryPreview(
  devPoints: DevPointsAllocation,
  barracksLevel: number,
): { gold: number; food: number; population: number } | null {
  const row = INFANTRY_BY_BARRACKS_LEVEL[barracksLevel];
  if (!row) return null;
  const m = devMults(devPoints);
  return {
    gold: Math.ceil(row.goldCost * m.infantryTrainCost),
    food: Math.ceil(row.foodCost * m.infantryTrainCost),
    population: Math.ceil(row.popCost * m.infantryTrainCost),
  };
}

export function formatSeconds(sec: number): string {
  if (sec >= 60) {
    const m = Math.floor(sec / 60);
    const s = Math.round(sec % 60);
    return s > 0 ? `${m}m ${s}s` : `${m}m`;
  }
  return `${Math.round(sec)}s`;
}
