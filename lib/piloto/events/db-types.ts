import type { BuildingType, NationModifierKey } from "../types";

export type PilotoGameEventTrigger = "ON_NEW_GAME";

export type PilotoModifierScope = "GLOBAL" | "NATION" | "BUILDING_TYPE";

/** DTO serializado desde API / BD para motor y UI del piloto. */
export interface PilotoGameEventDTO {
  slug: string;
  title: string;
  bodyTemplate: string;
  effectsSummary: string;
  imageSrc: string | null;
  iconKey: string | null;
  durationMs: number;
  startProbability: number;
  trigger: PilotoGameEventTrigger;
  once: boolean;
  isActive: boolean;
  scope: PilotoModifierScope;
  targetBuildingType: BuildingType | null;
  modifiers: Partial<Record<NationModifierKey, number>>;
  sortOrder: number;
}

export function formatEventBody(template: string, nationName: string): string {
  return template.replaceAll("{nationName}", nationName);
}
