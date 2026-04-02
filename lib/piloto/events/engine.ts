import type { BuildingType, GameState, NationModifierKey, PilotoModifierScope } from "../types";
import { formatEventBody } from "./db-types";
import type { PilotoGameEventDTO } from "./db-types";
import { getEventDef, PILOTO_SLUG_HAMBRUNA } from "./registry";

export interface EventPresentation {
  title: string;
  body: string;
  imageSrc: string | null;
  iconKey: string | null;
  effectsLine: string;
}

export type FireEventResult =
  | { ok: true; presentation: EventPresentation }
  | { ok: false; reason: string };

function modifierActive(m: { endsAtMs: number }, nowMs: number): boolean {
  return m.endsAtMs > nowMs;
}

function normalizeScope(scope: PilotoModifierScope | undefined): PilotoModifierScope {
  return scope ?? "NATION";
}

export function pruneExpiredNationModifiers(state: GameState, nowMs: number): void {
  state.activeNationModifiers = state.activeNationModifiers.filter((m) =>
    modifierActive(m, nowMs),
  );
}

/** Multiplicadores agregados (GLOBAL + NATION). No incluye BUILDING_TYPE. */
export function activeIncomeMultiplier(
  state: GameState,
  nowMs: number,
  key: NationModifierKey,
): number {
  let p = 1;
  for (const m of state.activeNationModifiers) {
    if (!modifierActive(m, nowMs)) continue;
    const scope = normalizeScope(m.scope);
    if (scope === "BUILDING_TYPE") continue;
    const mu = m.mults[key];
    if (mu !== undefined) p *= mu;
  }
  return p;
}

/** Producto de multiplicadores de eventos con alcance BUILDING_TYPE para un tipo de edificio. */
export function buildingTypeIncomeMultiplier(
  state: GameState,
  nowMs: number,
  key: NationModifierKey,
  buildingType: BuildingType,
): number {
  let p = 1;
  for (const m of state.activeNationModifiers) {
    if (!modifierActive(m, nowMs)) continue;
    if (normalizeScope(m.scope) !== "BUILDING_TYPE") continue;
    if (m.targetBuildingType !== buildingType) continue;
    const mu = m.mults[key];
    if (mu !== undefined) p *= mu;
  }
  return p;
}

function presentationFromDto(def: PilotoGameEventDTO, state: GameState): EventPresentation {
  return {
    title: def.title,
    body: formatEventBody(def.bodyTemplate, state.setup.nationName),
    imageSrc: def.imageSrc,
    iconKey: def.iconKey,
    effectsLine: def.effectsSummary,
  };
}

function applyDtoToState(state: GameState, def: PilotoGameEventDTO, nowMs: number): void {
  if (def.slug === PILOTO_SLUG_HAMBRUNA) {
    state.population = Math.max(1, Math.floor(state.population * 0.9));
    state.famineDrain = { elapsedSec: 0 };
    if (def.once) state.firedEventIds.push(def.slug);
    return;
  }

  const id = `nm-${state.nextNationModifierId++}`;
  state.activeNationModifiers.push({
    id,
    defId: def.slug,
    startedAtMs: nowMs,
    endsAtMs: nowMs + def.durationMs,
    mults: { ...def.modifiers },
    scope: def.scope,
    targetBuildingType: def.targetBuildingType ?? undefined,
    iconKey: def.iconKey,
  });
  if (def.once) state.firedEventIds.push(def.slug);
}

export function fireEventByDef(
  state: GameState,
  def: PilotoGameEventDTO,
  nowMs: number,
): FireEventResult {
  if (!def.isActive) return { ok: false, reason: "Evento inactivo." };
  if (def.once && state.firedEventIds.includes(def.slug)) {
    return { ok: false, reason: "Este evento ya ocurrió en esta partida." };
  }
  applyDtoToState(state, def, nowMs);
  return { ok: true, presentation: presentationFromDto(def, state) };
}

/** Resuelve por slug en caché en memoria (poblada desde la API). */
export function fireEventById(state: GameState, defId: string, nowMs: number): FireEventResult {
  const def = getEventDef(defId);
  if (!def) return { ok: false, reason: "Evento desconocido." };
  return fireEventByDef(state, def, nowMs);
}
