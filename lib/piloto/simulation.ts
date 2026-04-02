import {
  MAP_SIZE,
  BASE_START,
  GOLD_INITIAL,
  FOOD_INITIAL,
  POP_INITIAL,
  FOOD_PER_CAPITA_BASE,
  STARVE_POP_PER_FOOD_DEFICIT,
  EVENT_FAMINE_DRAIN_BASE_PER_SEC,
  EVENT_FAMINE_DRAIN_PROGRESS_PER_SEC,
  baseFoodProductionPerSec,
  BASE_LEVEL_EFFECTS,
  FARM_THRESHOLDS,
  MINE_THRESHOLDS,
  FARM_PRODUCTION,
  MINE_PRODUCTION,
  upgradeDurationSec,
  BASE_T_REF,
  FARM_T_REF,
  MINE_T_REF,
  BARRACKS_T_REF,
  BASE_UPGRADE_COST,
  FARM_INITIAL_COST,
  FARM_UPGRADE_COST,
  MINE_INITIAL_COST,
  MINE_UPGRADE_COST,
  BARRACKS_INITIAL_COST,
  BARRACKS_UPGRADE_COST,
  INFANTRY_BY_BARRACKS_LEVEL,
  SPAWN_BFS_NEIGHBOR_DELTAS,
  UNIT_MOVE_CELLS_PER_SEC,
} from "./constants";
import { specializationZoneMultiplier } from "./bonuses";
import { devMults } from "./dev-points";
import {
  activeIncomeMultiplier,
  buildingTypeIncomeMultiplier,
  pruneExpiredNationModifiers,
} from "./events/engine";
import type {
  Building,
  BuildingType,
  GameIntentResult,
  GameSetup,
  GameState,
} from "./types";

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

export function createInitialState(setup: GameSetup, nowMs: number): GameState {
  const state: GameState = {
    setup,
    gold: GOLD_INITIAL,
    food: FOOD_INITIAL,
    population: POP_INITIAL,
    buildings: [
      {
        id: "b-0",
        type: "base",
        x: BASE_START.x,
        y: BASE_START.y,
        level: 1,
        pendingUpgrade: null,
        pendingBuild: null,
      },
    ],
    units: [],
    nextBuildingId: 1,
    nextUnitId: 1,
    nextNationModifierId: 1,
    lastTickMs: nowMs,
    activeNationModifiers: [],
    firedEventIds: [],
    famineDrain: null,
  };

  const startCell = findSpawnCell(state, BASE_START.x, BASE_START.y);
  if (startCell) {
    state.units.push({
      id: `u-${state.nextUnitId++}`,
      x: startCell.x,
      y: startCell.y,
      barracksLevel: 1,
    });
  }

  return state;
}

function buildingAt(state: GameState, x: number, y: number): Building | null {
  return state.buildings.find((b) => b.x === x && b.y === y) ?? null;
}

export function hasBase(state: GameState): boolean {
  return state.buildings.some((b) => b.type === "base");
}

function effectiveResourceLevel(
  builtLevel: number,
  population: number,
  thresholds: readonly number[],
): number {
  let best = 0;
  for (let L = 1; L <= builtLevel; L++) {
    const need = thresholds[L] ?? 0;
    if (population >= need) best = L;
  }
  return best;
}

function isBuildingOperational(b: Building): boolean {
  return b.pendingBuild === null;
}

type DevIncomeMults = ReturnType<typeof devMults>;

type EconomyAccumulator = { gold: number; food: number; popGrowth: number };

/** Oro/comida/crecimiento brutos por edificio (incl. vecindad y eventos por tipo). Sin multiplicador nacional global. */
function buildingEconomyContributionRaw(
  state: GameState,
  b: Building,
  m: DevIncomeMults,
  pop: number,
  nowMs: number,
): { gold: number; food: number; popGrowth: number } {
  const zero = { gold: 0, food: 0, popGrowth: 0 };
  if (!isBuildingOperational(b)) return zero;
  const spec = specializationZoneMultiplier(state, b);
  if (b.type === "base") {
    const fx = BASE_LEVEL_EFFECTS[b.level];
    if (!fx) return zero;
    const gBase = fx.goldPerSec * m.goldIncome * spec;
    const fBase = baseFoodProductionPerSec(b.level) * m.foodIncome * spec;
    const gold = gBase * buildingTypeIncomeMultiplier(state, nowMs, "goldIncome", b.type);
    const food = fBase * buildingTypeIncomeMultiplier(state, nowMs, "foodGrossIncome", b.type);
    const popGrowth = b.pendingUpgrade
      ? 0
      : fx.popGrowthPerSec * m.popGrowth * spec;
    return { gold, food, popGrowth };
  }
  if (b.pendingUpgrade) return zero;
  if (b.type === "farm") {
    const eff = effectiveResourceLevel(b.level, pop, FARM_THRESHOLDS);
    const fAdd = (FARM_PRODUCTION[eff] ?? 0) * m.foodIncome * spec;
    const food = fAdd * buildingTypeIncomeMultiplier(state, nowMs, "foodGrossIncome", b.type);
    return { gold: 0, food, popGrowth: 0 };
  }
  if (b.type === "mine") {
    const eff = effectiveResourceLevel(b.level, pop, MINE_THRESHOLDS);
    const gAdd = (MINE_PRODUCTION[eff] ?? 0) * m.goldIncome * spec;
    const gold = gAdd * buildingTypeIncomeMultiplier(state, nowMs, "goldIncome", b.type);
    return { gold, food: 0, popGrowth: 0 };
  }
  return zero;
}

function appendOperationalBuildingEconomy(
  state: GameState,
  b: Building,
  m: DevIncomeMults,
  pop: number,
  acc: EconomyAccumulator,
  nowMs: number,
): void {
  const slice = buildingEconomyContributionRaw(state, b, m, pop, nowMs);
  acc.gold += slice.gold;
  acc.food += slice.food;
  acc.popGrowth += slice.popGrowth;
}

export interface BuildingEconomyDisplay {
  goldPerSec: number;
  foodPerSec: number;
  popGrowthPerSec: number;
  producing: boolean;
  /** Nivel de tabla FARM/MINE usado al calcular (puede ser menor que el construido). */
  resourceEffectiveLevel?: number;
  resourceBuiltLevel?: number;
}

/** Producción efectiva mostrada en UI (incluye multiplicadores nacionales globales de eventos). */
export function getBuildingEconomyDisplay(
  state: GameState,
  b: Building,
  nowMs: number = Date.now(),
): BuildingEconomyDisplay {
  const m = devMults(state.setup.devPoints);
  const pop = state.population;
  const raw = buildingEconomyContributionRaw(state, b, m, pop, nowMs);
  const goldMult = activeIncomeMultiplier(state, nowMs, "goldIncome");
  const foodMult = activeIncomeMultiplier(state, nowMs, "foodGrossIncome");
  const goldPerSec = raw.gold * goldMult;
  const foodPerSec = raw.food * foodMult;
  let resourceEffectiveLevel: number | undefined;
  let resourceBuiltLevel: number | undefined;
  if (b.type === "farm" && isBuildingOperational(b) && !b.pendingUpgrade) {
    resourceBuiltLevel = b.level;
    resourceEffectiveLevel = effectiveResourceLevel(b.level, pop, FARM_THRESHOLDS);
  } else if (b.type === "mine" && isBuildingOperational(b) && !b.pendingUpgrade) {
    resourceBuiltLevel = b.level;
    resourceEffectiveLevel = effectiveResourceLevel(b.level, pop, MINE_THRESHOLDS);
  }
  return {
    goldPerSec,
    foodPerSec,
    popGrowthPerSec: raw.popGrowth,
    producing: goldPerSec > 0 || foodPerSec > 0 || raw.popGrowth > 0,
    resourceEffectiveLevel,
    resourceBuiltLevel,
  };
}

/** Producción aproximada de un edificio nuevo en nv. 1 al completarse (sin bono de vecindad; el resto igual que en simulación). */
export function getNominalNewBuildingProduction(
  state: GameState,
  type: Exclude<BuildingType, "base">,
  nowMs: number = Date.now(),
): { goldPerSec: number; foodPerSec: number } | null {
  if (type === "barracks") return null;
  const m = devMults(state.setup.devPoints);
  const pop = state.population;
  const goldMult = activeIncomeMultiplier(state, nowMs, "goldIncome");
  const foodMult = activeIncomeMultiplier(state, nowMs, "foodGrossIncome");
  if (type === "farm") {
    const eff = effectiveResourceLevel(1, pop, FARM_THRESHOLDS);
    const fAdd = (FARM_PRODUCTION[eff] ?? 0) * m.foodIncome;
    const food =
      fAdd * buildingTypeIncomeMultiplier(state, nowMs, "foodGrossIncome", "farm");
    return { goldPerSec: 0, foodPerSec: food * foodMult };
  }
  const eff = effectiveResourceLevel(1, pop, MINE_THRESHOLDS);
  const gAdd = (MINE_PRODUCTION[eff] ?? 0) * m.goldIncome;
  const gold = gAdd * buildingTypeIncomeMultiplier(state, nowMs, "goldIncome", "mine");
  return { goldPerSec: gold * goldMult, foodPerSec: 0 };
}

function accumulateEconomyRates(
  state: GameState,
  m: DevIncomeMults,
  pop: number,
  nowMs: number,
): EconomyAccumulator {
  const acc: EconomyAccumulator = { gold: 0, food: 0, popGrowth: 0 };
  for (const b of state.buildings) {
    appendOperationalBuildingEconomy(state, b, m, pop, acc, nowMs);
  }
  return acc;
}

function countUnitsAt(state: GameState, x: number, y: number): number {
  return state.units.filter((u) => u.x === x && u.y === y).length;
}

function isUnitCellWalkable(state: GameState, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE) return false;
  return buildingAt(state, x, y) === null;
}

/** Unidades que no forman parte del grupo que se está moviendo (bloquean destino). */
function countStaticUnitsAt(
  state: GameState,
  x: number,
  y: number,
  movingIds: ReadonlySet<string>,
): number {
  return state.units.filter(
    (u) => u.x === x && u.y === y && !movingIds.has(u.id),
  ).length;
}

const cellKey = (x: number, y: number) => `${x},${y}`;

/**
 * Elige `n` celdas destino en bloque compacto centrado en (cx,cy), luego BFS si faltan.
 * Una celda sirve solo si es transitable, sin edificio y sin unidades ajenas al grupo en movimiento.
 */
function collectFormationTargets(
  state: GameState,
  cx: number,
  cy: number,
  n: number,
  movingIds: ReadonlySet<string>,
): { x: number; y: number }[] | null {
  if (n <= 0) return [];
  const reserved = new Set<string>();
  const targets: { x: number; y: number }[] = [];

  function tryTake(x: number, y: number): boolean {
    if (!isUnitCellWalkable(state, x, y)) return false;
    const k = cellKey(x, y);
    if (reserved.has(k)) return false;
    if (countStaticUnitsAt(state, x, y, movingIds) > 0) return false;
    reserved.add(k);
    targets.push({ x, y });
    return true;
  }

  const w = Math.ceil(Math.sqrt(n));
  const h = Math.ceil(n / w);
  let ox = cx - Math.floor((w - 1) / 2);
  let oy = cy - Math.floor((h - 1) / 2);
  ox = clamp(ox, 0, Math.max(0, MAP_SIZE - w));
  oy = clamp(oy, 0, Math.max(0, MAP_SIZE - h));

  for (let yy = oy; yy < oy + h && targets.length < n; yy++) {
    for (let xx = ox; xx < ox + w && targets.length < n; xx++) {
      tryTake(xx, yy);
    }
  }

  if (targets.length < n) {
    const q: { x: number; y: number }[] = [];
    const seen = new Set<string>();
    const enqueue = (x: number, y: number) => {
      if (x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE) return;
      const k = cellKey(x, y);
      if (seen.has(k)) return;
      seen.add(k);
      q.push({ x, y });
    };
    enqueue(cx, cy);
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const;
    while (q.length > 0 && targets.length < n) {
      const { x, y } = q.shift()!;
      if (!isUnitCellWalkable(state, x, y)) {
        for (const [dx, dy] of dirs) enqueue(x + dx, y + dy);
        continue;
      }
      tryTake(x, y);
      for (const [dx, dy] of dirs) enqueue(x + dx, y + dy);
    }
  }

  if (targets.length < n) return null;
  return targets;
}

/** Ruta celda a celda (primero en X hasta alinear, luego en Y). */
export function manhattanUnitPath(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): { x: number; y: number }[] {
  const path: { x: number; y: number }[] = [{ x: x0, y: y0 }];
  let x = x0;
  let y = y0;
  while (x !== x1 || y !== y1) {
    if (x < x1) x++;
    else if (x > x1) x--;
    else if (y < y1) y++;
    else if (y > y1) y--;
    path.push({ x, y });
  }
  return path;
}

function tickUnitMovement(state: GameState, dt: number): void {
  const secPerCell = 1 / UNIT_MOVE_CELLS_PER_SEC;
  for (const u of state.units) {
    const mov = u.unitMovement;
    if (!mov) continue;
    mov.stepProgressSec += dt;
    while (mov.stepProgressSec >= secPerCell && mov.pathIndex < mov.path.length - 1) {
      mov.stepProgressSec -= secPerCell;
      mov.pathIndex += 1;
      const c = mov.path[mov.pathIndex];
      u.x = c.x;
      u.y = c.y;
    }
    if (mov.pathIndex >= mov.path.length - 1) u.unitMovement = null;
  }
}

/**
 * Primera celda libre (sin unidades) alcanzable desde el edificio por BFS
 * en 8 direcciones; distancia mínima en pasos de rey (Chebyshev vía BFS).
 */
export function findSpawnCell(
  state: GameState,
  bx: number,
  by: number,
): { x: number; y: number } | null {
  if (bx < 0 || by < 0 || bx >= MAP_SIZE || by >= MAP_SIZE) return null;

  const visited = new Set<string>();
  const queue: { x: number; y: number }[] = [{ x: bx, y: by }];
  visited.add(`${bx},${by}`);
  let qi = 0;

  while (qi < queue.length) {
    const { x, y } = queue[qi++]!;
    if (buildingAt(state, x, y)) {
      for (const [dx, dy] of SPAWN_BFS_NEIGHBOR_DELTAS) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= MAP_SIZE || ny >= MAP_SIZE) continue;
        const key = `${nx},${ny}`;
        if (visited.has(key)) continue;
        visited.add(key);
        queue.push({ x: nx, y: ny });
      }
      continue;
    }
    if (countUnitsAt(state, x, y) === 0) return { x, y };
    for (const [dx, dy] of SPAWN_BFS_NEIGHBOR_DELTAS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= MAP_SIZE || ny >= MAP_SIZE) continue;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;
      visited.add(key);
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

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

function initialCost(type: Exclude<BuildingType, "base">): {
  gold: number;
  food: number;
} {
  switch (type) {
    case "farm":
      return FARM_INITIAL_COST;
    case "mine":
      return MINE_INITIAL_COST;
    case "barracks":
      return BARRACKS_INITIAL_COST;
  }
}

function upgradeCostRow(
  type: BuildingType,
  targetLevel: number,
): { gold: number; food: number } | null {
  if (targetLevel <= 1) return null;
  switch (type) {
    case "base":
      return BASE_UPGRADE_COST[targetLevel] ?? null;
    case "farm":
      return FARM_UPGRADE_COST[targetLevel] ?? null;
    case "mine":
      return MINE_UPGRADE_COST[targetLevel] ?? null;
    case "barracks":
      return BARRACKS_UPGRADE_COST[targetLevel] ?? null;
  }
}

/** Progreso 0–1 entre `startedAtMs` y `endsAtMs` (para barras de UI). */
export function timerProgress(
  startedAtMs: number,
  endsAtMs: number,
  nowMs: number,
): number {
  const total = endsAtMs - startedAtMs;
  if (total <= 0) return 1;
  return clamp((nowMs - startedAtMs) / total, 0, 1);
}

export function processQueues(state: GameState, nowMs: number): void {
  for (const b of state.buildings) {
    if (b.pendingBuild !== null && nowMs >= b.pendingBuild.endsAtMs) {
      b.pendingBuild = null;
    }
    if (b.pendingUpgrade !== null && nowMs >= b.pendingUpgrade.endsAtMs) {
      b.level = b.pendingUpgrade.targetLevel;
      b.pendingUpgrade = null;
    }
  }
}

/** Aplaza colas de construcción/mejora cuando el reloj real sigue pero el juego está pausado (p. ej. menú). */
export function extendPendingDeadlines(state: GameState, deltaMs: number): void {
  if (deltaMs <= 0) return;
  for (const b of state.buildings) {
    if (b.pendingBuild !== null) {
      b.pendingBuild = {
        ...b.pendingBuild,
        endsAtMs: b.pendingBuild.endsAtMs + deltaMs,
        startedAtMs: b.pendingBuild.startedAtMs + deltaMs,
      };
    }
    if (b.pendingUpgrade !== null) {
      b.pendingUpgrade = {
        ...b.pendingUpgrade,
        endsAtMs: b.pendingUpgrade.endsAtMs + deltaMs,
        startedAtMs: b.pendingUpgrade.startedAtMs + deltaMs,
      };
    }
  }
  for (const mod of state.activeNationModifiers) {
    mod.endsAtMs += deltaMs;
    mod.startedAtMs += deltaMs;
  }
}

export interface DerivedRates {
  goldPerSec: number;
  foodPerSec: number;
  popGrowthPerSec: number;
  foodConsumptionPerSec: number;
}

export function getDerivedRates(state: GameState, nowMs: number = Date.now()): DerivedRates {
  const m = devMults(state.setup.devPoints);
  const pop = state.population;
  const { gold: goldPerSec, food: foodPerGross, popGrowth: popGrowthPerSec } =
    accumulateEconomyRates(state, m, pop, nowMs);

  const goldMult = activeIncomeMultiplier(state, nowMs, "goldIncome");
  const foodGrossMult = activeIncomeMultiplier(state, nowMs, "foodGrossIncome");
  const goldAdj = goldPerSec * goldMult;
  const foodGrossAdj = foodPerGross * foodGrossMult;

  const popFood =
    (pop * FOOD_PER_CAPITA_BASE) / m.popFoodEfficiency +
    state.units.reduce(
      (s, u) =>
        s + (INFANTRY_BY_BARRACKS_LEVEL[u.barracksLevel]?.foodUpkeepPerSec ?? 0),
      0,
    );

  return {
    goldPerSec: goldAdj,
    foodPerSec: foodGrossAdj - popFood,
    popGrowthPerSec,
    foodConsumptionPerSec: popFood,
  };
}

/**
 * Avanza simulación. Período `dt` en segundos (acotado por el llamante).
 */
export function tickSimulation(
  state: GameState,
  nowMs: number,
  dt: number,
): void {
  processQueues(state, nowMs);
  pruneExpiredNationModifiers(state, nowMs);
  tickUnitMovement(state, dt);
  const m = devMults(state.setup.devPoints);
  const pop = state.population;
  const rates = accumulateEconomyRates(state, m, pop, nowMs);
  const goldMult = activeIncomeMultiplier(state, nowMs, "goldIncome");
  const foodGrossMult = activeIncomeMultiplier(state, nowMs, "foodGrossIncome");
  const goldRate = rates.gold * goldMult;
  const foodProd = rates.food * foodGrossMult;
  const popGrowthBase = rates.popGrowth;

  const unitFood = state.units.reduce(
    (s, u) =>
      s + (INFANTRY_BY_BARRACKS_LEVEL[u.barracksLevel]?.foodUpkeepPerSec ?? 0),
    0,
  );
  const popFood =
    (pop * FOOD_PER_CAPITA_BASE) / m.popFoodEfficiency + unitFood;
  const foodNet = foodProd - popFood;

  state.gold += goldRate * dt;
  state.food += foodNet * dt;
  if (state.food < 0) state.food = 0;

  const foodEmpty = state.food <= 1e-6;
  let dPop: number;
  if (foodEmpty && foodNet < 0) {
    // Sin reservas y consumiendo más de lo que se produce: no crece la población;
    // baja hasta que consumo ≤ producción (balance comida/s ≥ 0).
    dPop = foodNet * STARVE_POP_PER_FOOD_DEFICIT * dt;
  } else {
    dPop = popGrowthBase * dt;
  }

  if (state.famineDrain) {
    if (foodNet > 0) {
      state.famineDrain = null;
    } else {
      state.famineDrain.elapsedSec += dt;
      const mult =
        1 +
        EVENT_FAMINE_DRAIN_PROGRESS_PER_SEC * state.famineDrain.elapsedSec;
      dPop -= EVENT_FAMINE_DRAIN_BASE_PER_SEC * mult * dt;
    }
  }

  state.population += dPop;
  state.population = clamp(state.population, 1, 1e12);

  state.lastTickMs = nowMs;
}

export function tryPlaceBuilding(
  state: GameState,
  nowMs: number,
  type: Exclude<BuildingType, "base">,
  x: number,
  y: number,
): GameIntentResult {
  if (!hasBase(state)) return { ok: false, reason: "Se requiere una Base." };
  if (x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE)
    return { ok: false, reason: "Fuera del mapa." };
  if (buildingAt(state, x, y)) return { ok: false, reason: "Celda ocupada." };

  const cost = initialCost(type);
  if (state.gold < cost.gold) return { ok: false, reason: "Oro insuficiente." };
  if (state.food < cost.food)
    return { ok: false, reason: "Comida insuficiente." };

  const tRef = tRefForType(type);
  const durationSec = upgradeDurationSec(tRef, 2);
  state.gold -= cost.gold;
  state.food -= cost.food;
  const id = `b-${state.nextBuildingId++}`;
  state.buildings.push({
    id,
    type,
    x,
    y,
    level: 1,
    pendingUpgrade: null,
    pendingBuild: {
      endsAtMs: nowMs + durationSec * 1000,
      startedAtMs: nowMs,
    },
  });
  return { ok: true };
}

export function tryUpgradeBuilding(
  state: GameState,
  nowMs: number,
  buildingId: string,
): GameIntentResult {
  const b = state.buildings.find((x) => x.id === buildingId);
  if (!b) return { ok: false, reason: "Edificio no encontrado." };
  if (b.pendingBuild !== null)
    return { ok: false, reason: "Aún en construcción." };
  if (b.pendingUpgrade !== null)
    return { ok: false, reason: "Ya hay una mejora en curso." };
  if (b.level >= 5) return { ok: false, reason: "Nivel máximo." };

  const target = b.level + 1;
  const cost = upgradeCostRow(b.type, target);
  if (!cost) return { ok: false, reason: "Sin datos de coste." };

  const pop = state.population;
  if (b.type === "farm") {
    const need = FARM_THRESHOLDS[target];
    if (need !== undefined && pop < need)
      return { ok: false, reason: `Población insuficiente (≥${need}).` };
  }
  if (b.type === "mine") {
    const need = MINE_THRESHOLDS[target];
    if (need !== undefined && pop < need)
      return { ok: false, reason: `Población insuficiente (≥${need}).` };
  }

  if (state.gold < cost.gold) return { ok: false, reason: "Oro insuficiente." };
  if (state.food < cost.food)
    return { ok: false, reason: "Comida insuficiente." };

  const tRef = tRefForType(b.type);
  const durationSec = upgradeDurationSec(tRef, target);
  state.gold -= cost.gold;
  state.food -= cost.food;
  b.pendingUpgrade = {
    targetLevel: target,
    endsAtMs: nowMs + durationSec * 1000,
    startedAtMs: nowMs,
  };
  return { ok: true };
}

export function tryTrainInfantry(
  state: GameState,
  barracksId: string,
): GameIntentResult {
  const b = state.buildings.find((x) => x.id === barracksId);
  if (!b || b.type !== "barracks")
    return { ok: false, reason: "Cuartel no válido." };
  if (b.pendingBuild !== null)
    return { ok: false, reason: "Cuartel en construcción." };
  if (b.pendingUpgrade !== null)
    return { ok: false, reason: "Cuartel mejorándose." };

  const level = b.level;
  const row = INFANTRY_BY_BARRACKS_LEVEL[level];
  if (!row) return { ok: false, reason: "Nivel de cuartel inválido." };

  const m = devMults(state.setup.devPoints);
  const gCost = Math.ceil(row.goldCost * m.infantryTrainCost);
  const fCost = Math.ceil(row.foodCost * m.infantryTrainCost);
  const pCost = Math.ceil(row.popCost * m.infantryTrainCost);

  if (state.gold < gCost) return { ok: false, reason: "Oro insuficiente." };
  if (state.food < fCost) return { ok: false, reason: "Comida insuficiente." };
  if (state.population < pCost)
    return { ok: false, reason: "Población insuficiente." };

  const cell = findSpawnCell(state, b.x, b.y);
  if (!cell) return { ok: false, reason: "Sin espacio para tropas cerca." };

  state.gold -= gCost;
  state.food -= fCost;
  state.population -= pCost;
  const id = `u-${state.nextUnitId++}`;
  state.units.push({
    id,
    x: cell.x,
    y: cell.y,
    barracksLevel: level,
  });
  return { ok: true };
}

/**
 * Orden de marcha: las unidades avanzan celda a celda (`tickSimulation` / `UNIT_MOVE_CELLS_PER_SEC`).
 * Varias unidades forman un bloque: cada una recibe una celda distinta alrededor del clic (una unidad/celda).
 */
export function tryMoveUnits(
  state: GameState,
  unitIds: string[],
  tx: number,
  ty: number,
): GameIntentResult {
  if (unitIds.length === 0) return { ok: false, reason: "Nada seleccionado." };
  if (tx < 0 || ty < 0 || tx >= MAP_SIZE || ty >= MAP_SIZE)
    return { ok: false, reason: "Destino fuera del mapa." };

  const moving = state.units.filter((u) => unitIds.includes(u.id));
  if (moving.length === 0)
    return { ok: false, reason: "Unidades no encontradas." };

  const movingSet = new Set(unitIds);
  const targets = collectFormationTargets(state, tx, ty, moving.length, movingSet);
  if (!targets) {
    return {
      ok: false,
      reason: "No hay suficientes celdas libres cerca del destino para formar el bloque.",
    };
  }

  moving.sort((a, b) => a.y - b.y || a.x - b.x || a.id.localeCompare(b.id));

  for (let i = 0; i < moving.length; i++) {
    const u = moving[i]!;
    const dest = targets[i]!;
    const path = manhattanUnitPath(u.x, u.y, dest.x, dest.y);
    if (path.length <= 1) {
      u.unitMovement = null;
      continue;
    }
    u.unitMovement = {
      path,
      pathIndex: 0,
      stepProgressSec: 0,
    };
  }
  return { ok: true };
}
