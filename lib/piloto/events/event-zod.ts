import { z } from "zod";
import type { PilotoGameEventDTO } from "./db-types";

export const nationModifierKeysSchema = z
  .object({
    goldIncome: z.number().finite().positive().optional(),
    foodGrossIncome: z.number().finite().positive().optional(),
  })
  .strict();

export const pilotoEventTriggerSchema = z.enum(["ON_NEW_GAME"]);

export const pilotoModifierScopeSchema = z.enum(["GLOBAL", "NATION", "BUILDING_TYPE"]);

export const buildingTypeSchema = z.enum(["base", "farm", "mine", "barracks"]);

/** Respuesta pública del listado de eventos activos (piloto). */
export const pilotoGameEventDTOSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  bodyTemplate: z.string(),
  effectsSummary: z.string().min(1),
  imageSrc: z.string().nullable(),
  iconKey: z.string().nullable(),
  durationMs: z.number().int().nonnegative(),
  startProbability: z.number().min(0).max(100),
  trigger: pilotoEventTriggerSchema,
  once: z.boolean(),
  isActive: z.boolean(),
  scope: pilotoModifierScopeSchema,
  targetBuildingType: buildingTypeSchema.nullable(),
  modifiers: nationModifierKeysSchema,
  sortOrder: z.number().int(),
});

export const pilotoGameEventsListSchema = z.array(pilotoGameEventDTOSchema);

export const pilotoGameEventCreateSchema = z
  .object({
    slug: z
      .string()
      .min(1)
      .max(64)
      .regex(/^[a-z][a-z0-9_]*$/),
    title: z.string().min(1).max(191),
    bodyTemplate: z.string(),
    effectsSummary: z.string().min(1).max(191),
    imageSrc: z.string().max(500).nullable(),
    iconKey: z.string().max(191).nullable(),
    durationMs: z.number().int().positive().max(86_400_000),
    startProbability: z.number().min(0).max(100),
    trigger: pilotoEventTriggerSchema,
    once: z.boolean(),
    isActive: z.boolean(),
    scope: pilotoModifierScopeSchema,
    targetBuildingType: buildingTypeSchema.nullable(),
    modifiers: nationModifierKeysSchema,
    sortOrder: z.number().int(),
  })
  .superRefine((data, ctx) => {
    if (data.scope === "BUILDING_TYPE" && data.targetBuildingType == null) {
      ctx.addIssue({
        code: "custom",
        message: "targetBuildingType es obligatorio si scope es BUILDING_TYPE",
        path: ["targetBuildingType"],
      });
    }
    const hasMod =
      data.modifiers.goldIncome != null || data.modifiers.foodGrossIncome != null;
    if (!hasMod) {
      ctx.addIssue({
        code: "custom",
        message: "Define al menos un modificador (oro o comida)",
        path: ["modifiers"],
      });
    }
  });

export type PilotoGameEventCreateInput = z.infer<typeof pilotoGameEventCreateSchema>;

export function parseModifiersJson(raw: unknown): PilotoGameEventDTO["modifiers"] {
  const parsed = nationModifierKeysSchema.safeParse(raw);
  if (!parsed.success) return {};
  return parsed.data;
}
