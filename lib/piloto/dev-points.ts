import type { DevPointsAllocation } from "./types";

/** Bonus compuesto por punto: ×1.1 cada uno (piloto_oslyn §3.3). */
export function compoundMult(points: number): number {
  return 1.1 ** Math.max(0, points);
}

/**
 * Multiplicadores derivados de los puntos de desarrollo ( decisión plan MVP ):
 * - Oro/s / Comida/s / Crecimiento población: × 1.1^pts sobre ingresos o ritmo pasivo base.
 * - Infantería: divide costes de entrenamiento (oro, comida, población) entre 1.1^pts.
 * - Población (stat): reduce consumo de comida per cápita base dividiendo por 1.1^pts.
 */
export function devMults(d: DevPointsAllocation) {
  return {
    goldIncome: compoundMult(d.goldRate),
    foodIncome: compoundMult(d.foodRate),
    popGrowth: compoundMult(d.popGrowth),
    /** Multiplicador de coste de reclutamiento = 1 / 1.1^pts (más puntos = más barato). */
    infantryTrainCost: 1 / compoundMult(d.infantry),
    /** Consumo per cápita base se divide por esto (más puntos = menos hambre). */
    popFoodEfficiency: compoundMult(d.popConsumption),
  };
}

export function totalDevPoints(d: DevPointsAllocation): number {
  return (
    d.goldRate +
    d.foodRate +
    d.infantry +
    d.popGrowth +
    d.popConsumption
  );
}

export const DEFAULT_DEV_POINTS: DevPointsAllocation = {
  goldRate: 1,
  foodRate: 1,
  infantry: 0,
  popGrowth: 1,
  popConsumption: 0,
};
