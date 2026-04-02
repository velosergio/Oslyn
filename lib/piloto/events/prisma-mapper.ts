import type { PilotoGameEventModel } from "@/app/generated/prisma/models/PilotoGameEvent";
import type { PilotoGameEventDTO } from "./db-types";
import { parseModifiersJson } from "./event-zod";

export function pilotoGameEventRowToDTO(row: PilotoGameEventModel): PilotoGameEventDTO {
  return {
    slug: row.slug,
    title: row.title,
    bodyTemplate: row.bodyTemplate,
    effectsSummary: row.effectsSummary,
    imageSrc: row.imageSrc,
    iconKey: row.iconKey,
    durationMs: row.durationMs,
    startProbability: row.startProbability,
    trigger: row.trigger,
    once: row.once,
    isActive: row.isActive,
    scope: row.scope,
    targetBuildingType: row.targetBuildingType,
    modifiers: parseModifiersJson(row.modifiers),
    sortOrder: row.sortOrder,
  };
}
