export type BuildingType = "base" | "farm" | "mine" | "barracks";

export interface Building {
  id: string;
  type: BuildingType;
  x: number;
  y: number;
  level: number;
  /** Trabajo en curso: subir a `targetLevel` */
  pendingUpgrade: {
    targetLevel: number;
    endsAtMs: number;
    startedAtMs: number;
  } | null;
  /** En construcción desde cero (solo no-base) */
  pendingBuild: { endsAtMs: number; startedAtMs: number } | null;
}

/** Marcha Manhattan en curso hacia `path[path.length - 1]`. */
export interface UnitMovement {
  path: { x: number; y: number }[];
  pathIndex: number;
  stepProgressSec: number;
}

export interface Unit {
  id: string;
  x: number;
  y: number;
  /** Nivel del cuartel con el que se entrenó (1..5) */
  barracksLevel: number;
  /** Desplazamiento por celdas (simulación); si existe, `x,y` son la celda actual. */
  unitMovement?: UnitMovement | null;
}

/** Disposición visual de la bandera en el editor. */
export type FlagLayout =
  | "stripes-h"
  | "stripes-v"
  | "stripes-diag-ltr"
  | "stripes-diag-rtl"
  | "quarters"
  | "cross"
  | "saltire"
  | "border"
  | "rings";

/** Configuración de bandera (editor). */
export interface FlagConfig {
  /** Entre 1 y 6 colores (orden importa en franjas y anillos). */
  colors: string[];
  layout: FlagLayout;
}

/** Reparto de 3 puntos entre las 5 vías (suma debe ser 3). */
export interface DevPointsAllocation {
  goldRate: number;
  foodRate: number;
  infantry: number;
  popGrowth: number;
  popConsumption: number;
}

export interface GameSetup {
  nationName: string;
  flag: FlagConfig;
  devPoints: DevPointsAllocation;
}

/** Claves de modificadores nacionales (extensible). */
export type NationModifierKey = "goldIncome" | "foodGrossIncome";

export type PilotoModifierScope = "GLOBAL" | "NATION" | "BUILDING_TYPE";

/** Instancia de buff/debuff temporal aplicada a la nación. */
export interface ActiveNationModifier {
  id: string;
  defId: string;
  startedAtMs: number;
  endsAtMs: number;
  mults: Partial<Record<NationModifierKey, number>>;
  scope?: PilotoModifierScope;
  targetBuildingType?: BuildingType;
  iconKey?: string | null;
}

/** Hambruna (evento): pérdida extra de población hasta recuperar balance neto de comida. */
export interface FamineDrainState {
  /** Segundos acumulados con el efecto activo (escala el drenaje). */
  elapsedSec: number;
}

export interface GameState {
  setup: GameSetup;
  gold: number;
  food: number;
  population: number;
  buildings: Building[];
  units: Unit[];
  nextBuildingId: number;
  nextUnitId: number;
  nextNationModifierId: number;
  lastTickMs: number;
  activeNationModifiers: ActiveNationModifier[];
  /** Eventos que ya se dispararon (p. ej. únicos por partida). */
  firedEventIds: string[];
  /** No null mientras dura la hambruna de evento. */
  famineDrain: FamineDrainState | null;
}

export type GameIntentResult =
  | { ok: true }
  | { ok: false; reason: string };
