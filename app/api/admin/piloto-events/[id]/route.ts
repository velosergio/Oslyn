import { auth } from "@/auth";
import type { PilotoGameEventModel } from "@/app/generated/prisma/models/PilotoGameEvent";
import {
  pilotoGameEventCreateSchema,
  parseModifiersJson,
  type PilotoGameEventCreateInput,
} from "@/lib/piloto/events/event-zod";
import { pilotoGameEventRowToDTO } from "@/lib/piloto/events/prisma-mapper";
import { prisma } from "@/lib/prisma";
import type { Session } from "next-auth";
import { NextResponse } from "next/server";

function requireAdmin(session: Session | null) {
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }
  if (session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Solo administradores." }, { status: 403 });
  }
  return null;
}

function toAdminRecord(row: PilotoGameEventModel) {
  return {
    id: row.id,
    ...pilotoGameEventRowToDTO(row),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function rowToCreateInput(row: PilotoGameEventModel): PilotoGameEventCreateInput {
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

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const deny = requireAdmin(session);
  if (deny) return deny;

  const { id } = await ctx.params;
  const row = await prisma.pilotoGameEvent.findUnique({ where: { id } });
  if (!row) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }
  return NextResponse.json(toAdminRecord(row));
}

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const deny = requireAdmin(session);
  if (deny) return deny;

  const { id } = await ctx.params;
  const existing = await prisma.pilotoGameEvent.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Cuerpo inválido." }, { status: 400 });
  }

  const patch = body as Record<string, unknown>;
  const base = rowToCreateInput(existing);
  const merged: PilotoGameEventCreateInput = {
    slug: typeof patch.slug === "string" ? patch.slug : base.slug,
    title: typeof patch.title === "string" ? patch.title : base.title,
    bodyTemplate: typeof patch.bodyTemplate === "string" ? patch.bodyTemplate : base.bodyTemplate,
    effectsSummary:
      typeof patch.effectsSummary === "string" ? patch.effectsSummary : base.effectsSummary,
    imageSrc:
      patch.imageSrc === null
        ? null
        : typeof patch.imageSrc === "string"
          ? patch.imageSrc
          : base.imageSrc,
    iconKey:
      patch.iconKey === null
        ? null
        : typeof patch.iconKey === "string"
          ? patch.iconKey
          : base.iconKey,
    durationMs:
      typeof patch.durationMs === "number" ? patch.durationMs : base.durationMs,
    startProbability:
      typeof patch.startProbability === "number"
        ? patch.startProbability
        : base.startProbability,
    trigger:
      patch.trigger === "ON_NEW_GAME" ? patch.trigger : base.trigger,
    once: typeof patch.once === "boolean" ? patch.once : base.once,
    isActive: typeof patch.isActive === "boolean" ? patch.isActive : base.isActive,
    scope:
      patch.scope === "GLOBAL" || patch.scope === "NATION" || patch.scope === "BUILDING_TYPE"
        ? patch.scope
        : base.scope,
    targetBuildingType:
      patch.targetBuildingType === null
        ? null
        : patch.targetBuildingType === "base" ||
            patch.targetBuildingType === "farm" ||
            patch.targetBuildingType === "mine" ||
            patch.targetBuildingType === "barracks"
          ? patch.targetBuildingType
          : base.targetBuildingType,
    modifiers:
      typeof patch.modifiers === "object" && patch.modifiers !== null && !Array.isArray(patch.modifiers)
        ? { ...base.modifiers, ...(patch.modifiers as PilotoGameEventCreateInput["modifiers"]) }
        : base.modifiers,
    sortOrder: typeof patch.sortOrder === "number" ? patch.sortOrder : base.sortOrder,
  };

  const parsed = pilotoGameEventCreateSchema.safeParse(merged);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validación fallida.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  try {
    const row = await prisma.pilotoGameEvent.update({
      where: { id },
      data: {
        slug: data.slug,
        title: data.title,
        bodyTemplate: data.bodyTemplate,
        effectsSummary: data.effectsSummary,
        imageSrc: data.imageSrc,
        iconKey: data.iconKey,
        durationMs: data.durationMs,
        startProbability: data.startProbability,
        trigger: data.trigger,
        once: data.once,
        isActive: data.isActive,
        scope: data.scope,
        targetBuildingType: data.targetBuildingType,
        modifiers: data.modifiers,
        sortOrder: data.sortOrder,
      },
    });
    return NextResponse.json(toAdminRecord(row));
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Error al actualizar.";
    if (msg.includes("Unique constraint")) {
      return NextResponse.json({ error: "El slug ya existe." }, { status: 409 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const deny = requireAdmin(session);
  if (deny) return deny;

  const { id } = await ctx.params;
  try {
    await prisma.pilotoGameEvent.delete({ where: { id } });
  } catch {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }
  return new NextResponse(null, { status: 204 });
}
