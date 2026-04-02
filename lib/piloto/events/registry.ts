import type { PilotoGameEventDTO } from "./db-types";

/** Slugs estables (coinciden con `firedEventIds` / guardado). */
export const PILOTO_SLUG_FOUNDATION_FESTIVALS = "foundation_festivals";
export const PILOTO_SLUG_DEVELOPER_BLESSING = "developer_blessing";
/** Efecto de motor: −10% población y drenaje progresivo hasta balance comida/s > 0 (ver `engine.ts`). */
export const PILOTO_SLUG_HAMBRUNA = "hambruna";

/** @deprecated Usar PILOTO_SLUG_FOUNDATION_FESTIVALS */
export const PILOTO_EVENT_FOUNDATION_FESTIVALS = PILOTO_SLUG_FOUNDATION_FESTIVALS;

let runtimeBySlug = new Map<string, PilotoGameEventDTO>();

export function setPilotoEventDefinitions(defs: PilotoGameEventDTO[]): void {
  runtimeBySlug = new Map(defs.map((d) => [d.slug, d]));
}

export function getEventDef(slug: string): PilotoGameEventDTO | undefined {
  return runtimeBySlug.get(slug);
}
