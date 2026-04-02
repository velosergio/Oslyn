/** Datos de diseño alineados con piloto_oslyn.md §4 y §7 */

export const MAP_SIZE = 100;
export const BASE_START = { x: 50, y: 50 };

export const GOLD_INITIAL = 500;
/** Stock inicial de comida (no figura en el doc; necesario para economía con flujos). */
export const FOOD_INITIAL = 300;
export const POP_INITIAL = 100;

export const FOOD_PER_CAPITA_BASE = 0.01;

/** Velocidad de marcha en simulación: celdas Manhattan por segundo entre pasos. */
export const UNIT_MOVE_CELLS_PER_SEC = 2.5;

/** Factor: si comida = 0 y flujo neto negativo, pérdida de población ∝ déficit. */
export const STARVE_POP_PER_FOOD_DEFICIT = 0.08;

/** Evento Hambruna: pérdida base de población/s (además del 10% al dispararse). */
export const EVENT_FAMINE_DRAIN_BASE_PER_SEC = 0.35;
/**
 * Por cada segundo que lleva activa la hambruna, el drenaje se multiplica por
 * `(1 + este valor × elapsedSec)`.
 */
export const EVENT_FAMINE_DRAIN_PROGRESS_PER_SEC = 0.025;

export const CELL_PIXELS = 28;

/** Comida pasiva de la Base: nv.1 = 2/s; cada nivel +20% compuesto (×1.2). */
export const BASE_FOOD_PER_SEC_LEVEL_1 = 2;
export const BASE_FOOD_LEVEL_MULT = 1.2;

export function baseFoodProductionPerSec(level: number): number {
  if (level < 1 || level > 5) return 0;
  return BASE_FOOD_PER_SEC_LEVEL_1 * BASE_FOOD_LEVEL_MULT ** (level - 1);
}

export const BASE_LEVEL_EFFECTS: Record<
  number,
  { goldPerSec: number; popGrowthPerSec: number }
> = {
  1: { goldPerSec: 0.1, popGrowthPerSec: 1 },
  2: { goldPerSec: 0.2, popGrowthPerSec: 10 },
  3: { goldPerSec: 0.5, popGrowthPerSec: 100 },
  4: { goldPerSec: 1.0, popGrowthPerSec: 200 },
  5: { goldPerSec: 1.5, popGrowthPerSec: 300 },
};

/** Umbral de población mínima (total) para que un nivel de Granja/Mina cuente como desbloqueado. */
export const FARM_THRESHOLDS = [0, 100, 200, 500, 1000, 5000] as const;
export const MINE_THRESHOLDS = [0, 100, 200, 500, 1000, 5000] as const;

export const FARM_PRODUCTION: Record<number, number> = {
  1: 2,
  2: 4,
  3: 6,
  4: 10,
  5: 20,
};
export const MINE_PRODUCTION: Record<number, number> = {
  1: 1,
  2: 2,
  3: 3,
  4: 5,
  5: 10,
};

/** Tiempo de mejora al pasar de nivel n-1 a n: T_ref × 1.25^(n-2). */
export function upgradeDurationSec(
  tRef: number,
  targetLevel: number,
): number {
  if (targetLevel <= 1) return tRef;
  return tRef * 1.25 ** (targetLevel - 2);
}

export const BASE_T_REF = 48;
export const FARM_T_REF = 40;
export const MINE_T_REF = 40;
export const BARRACKS_T_REF = 44;

/** Costes salto Base: índice = nivel destino (2..5) */
export const BASE_UPGRADE_COST: Record<number, { gold: number; food: number }> =
  {
    2: { gold: 400, food: 80 },
    3: { gold: 900, food: 200 },
    4: { gold: 2000, food: 500 },
    5: { gold: 4500, food: 1200 },
  };

export const FARM_INITIAL_COST = { gold: 120, food: 0 };
export const FARM_UPGRADE_COST: Record<number, { gold: number; food: number }> =
  {
    2: { gold: 150, food: 120 },
    3: { gold: 350, food: 280 },
    4: { gold: 800, food: 640 },
    5: { gold: 1800, food: 1440 },
  };

export const MINE_INITIAL_COST = { gold: 0, food: 40 };
export const MINE_UPGRADE_COST: Record<number, { gold: number; food: number }> =
  {
    2: { gold: 250, food: 40 },
    3: { gold: 600, food: 100 },
    4: { gold: 1400, food: 240 },
    5: { gold: 3200, food: 560 },
  };

export const BARRACKS_INITIAL_COST = { gold: 200, food: 60 };
export const BARRACKS_UPGRADE_COST: Record<
  number,
  { gold: number; food: number }
> = {
  2: { gold: 300, food: 100 },
  3: { gold: 700, food: 250 },
  4: { gold: 1600, food: 600 },
  5: { gold: 3600, food: 1400 },
};

/** Coste y consumo por tropa según nivel del Cuartel (nivel unidad = nivel cuartel). */
export const INFANTRY_BY_BARRACKS_LEVEL: Record<
  number,
  {
    popCost: number;
    foodCost: number;
    goldCost: number;
    foodUpkeepPerSec: number;
  }
> = {
  1: { popCost: 1, foodCost: 10, goldCost: 10, foodUpkeepPerSec: 0.005 },
  2: { popCost: 1, foodCost: 15, goldCost: 15, foodUpkeepPerSec: 0.01 },
  3: { popCost: 2, foodCost: 20, goldCost: 20, foodUpkeepPerSec: 0.05 },
  4: { popCost: 5, foodCost: 30, goldCost: 30, foodUpkeepPerSec: 0.1 },
  5: { popCost: 10, foodCost: 50, goldCost: 50, foodUpkeepPerSec: 0.1 },
};

/**
 * Vecinos para expandir BFS de spawn (sin incluir la celda origen).
 * Ortogonales primero, luego diagonales.
 */
export const SPAWN_BFS_NEIGHBOR_DELTAS: readonly [number, number][] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
  [1, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
];
