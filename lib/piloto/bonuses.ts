import { MAP_SIZE } from "./constants";
import type { Building, BuildingType, GameState } from "./types";

/** +10% producción por cada vecino ortogonal del mismo tipo (Zona de especialización). */
export const SPECIALIZATION_ZONE_BONUS_PER_NEIGHBOR = 0.1;

export type PilotoBonusId = "specialization-zone";

export interface PilotoBonusMeta {
  id: PilotoBonusId;
  label: string;
  /** Para atributo title y lectores de pantalla */
  description: string;
}

/** Bonificaciones definidas en el piloto (una entrada por regla; extensible). */
export const PILOTO_BONUS_CATALOG: readonly PilotoBonusMeta[] = [
  {
    id: "specialization-zone",
    label: "Zona de especialización",
    description:
      "Cada granja, mina o base gana +10% sobre su producción (oro, comida o crecimiento de población) por cada vecino en cruz del mismo tipo ya operativo. Los bonos se suman por vecino (hasta cuatro direcciones).",
  },
];

const ORTHO_DELTA: readonly [number, number][] = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
];

const ORTHO_DIR_LABEL = new Map<string, string>([
  ["0,-1", "Norte"],
  ["0,1", "Sur"],
  ["1,0", "Este"],
  ["-1,0", "Oeste"],
]);

const BUILDING_TYPE_SPANISH: Record<BuildingType, string> = {
  base: "Base",
  farm: "Granja",
  mine: "Mina",
  barracks: "Cuartel",
};

export type SpecializationAffects = "gold" | "food" | "popGrowth";

export interface SpecializationNeighborRow {
  directionLabel: string;
  typeLabel: string;
  level: number;
}

export interface SpecializationZonePanelInfo {
  neighborCount: number;
  multiplier: number;
  /** Porcentaje total acumulado (+10% por vecino) */
  bonusPercentAdditive: number;
  affects: SpecializationAffects[];
  /** Granja/mina en mejora: el multiplicador no suma producción hasta terminar */
  productionPaused: boolean;
  neighbors: SpecializationNeighborRow[];
}

/**
 * Detalle de Zona de especialización para un edificio concreto.
 * `null` si no aplica (cuartel, en construcción, o sin vecinos del mismo tipo).
 */
export function getSpecializationZonePanelInfo(
  state: GameState,
  b: Building,
): SpecializationZonePanelInfo | null {
  if (b.type === "barracks" || b.pendingBuild !== null) return null;
  const neighbors = listSpecializationNeighborRows(state, b);
  if (neighbors.length === 0) return null;

  const mult = specializationZoneMultiplier(state, b);
  let affects: SpecializationAffects[] = [];
  let productionPaused = false;

  if (b.type === "base") {
    affects = ["gold", "food"];
    if (!b.pendingUpgrade) affects.push("popGrowth");
  } else if (b.type === "farm") {
    affects = ["food"];
    if (b.pendingUpgrade) productionPaused = true;
  } else if (b.type === "mine") {
    affects = ["gold"];
    if (b.pendingUpgrade) productionPaused = true;
  }

  return {
    neighborCount: neighbors.length,
    multiplier: mult,
    bonusPercentAdditive: (mult - 1) * 100,
    affects,
    productionPaused,
    neighbors,
  };
}

function listSpecializationNeighborRows(
  state: GameState,
  b: Building,
): SpecializationNeighborRow[] {
  const rows: SpecializationNeighborRow[] = [];
  for (const [dx, dy] of ORTHO_DELTA) {
    const nx = b.x + dx;
    const ny = b.y + dy;
    if (nx < 0 || ny < 0 || nx >= MAP_SIZE || ny >= MAP_SIZE) continue;
    const other = cellBuilding(state, nx, ny);
    if (
      !other ||
      other.type !== b.type ||
      !isNeighborOperational(other)
    ) {
      continue;
    }
    const key = `${dx},${dy}`;
    rows.push({
      directionLabel: ORTHO_DIR_LABEL.get(key) ?? "",
      typeLabel: BUILDING_TYPE_SPANISH[other.type],
      level: other.level,
    });
  }
  return rows;
}

function cellBuilding(state: GameState, x: number, y: number): Building | undefined {
  return state.buildings.find((b) => b.x === x && b.y === y);
}

function isNeighborOperational(b: Building): boolean {
  return b.pendingBuild === null;
}

/** Cuenta vecinos ortogonales del mismo tipo y operativos (sin construcción pendiente). */
export function countOrthogonalSameTypeNeighbors(state: GameState, b: Building): number {
  let n = 0;
  for (const [dx, dy] of ORTHO_DELTA) {
    const nx = b.x + dx;
    const ny = b.y + dy;
    if (nx < 0 || ny < 0 || nx >= MAP_SIZE || ny >= MAP_SIZE) continue;
    const other = cellBuilding(state, nx, ny);
    if (
      other &&
      other.type === b.type &&
      isNeighborOperational(other)
    ) {
      n++;
    }
  }
  return n;
}

export function specializationZoneMultiplier(state: GameState, b: Building): number {
  return 1 + SPECIALIZATION_ZONE_BONUS_PER_NEIGHBOR * countOrthogonalSameTypeNeighbors(state, b);
}

/** Para UI: hay al menos un edificio con producción afectada y bonificación activa. */
export function hasAnySpecializationZoneBonus(state: GameState): boolean {
  for (const b of state.buildings) {
    if (b.pendingBuild !== null || b.type === "barracks") continue;
    if (b.type === "farm" || b.type === "mine") {
      if (b.pendingUpgrade) continue;
    }
    if (countOrthogonalSameTypeNeighbors(state, b) > 0) return true;
  }
  return false;
}

export function pilotoBonusIsActive(state: GameState, id: PilotoBonusId): boolean {
  switch (id) {
    case "specialization-zone":
      return hasAnySpecializationZoneBonus(state);
    default:
      return false;
  }
}
