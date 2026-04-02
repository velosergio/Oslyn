import { auth } from "@/auth";
import type { PilotoGameEventModel } from "@/app/generated/prisma/models/PilotoGameEvent";
import { pilotoGameEventCreateSchema } from "@/lib/piloto/events/event-zod";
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

export async function GET() {
  const session = await auth();
  const deny = requireAdmin(session);
  if (deny) return deny;

  const rows = await prisma.pilotoGameEvent.findMany({
    orderBy: [{ sortOrder: "asc" }, { slug: "asc" }],
  });

  return NextResponse.json(rows.map(toAdminRecord));
}

export async function POST(req: Request) {
  const session = await auth();
  const deny = requireAdmin(session);
  if (deny) return deny;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = pilotoGameEventCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validación fallida.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const data = parsed.data;
  try {
    const row = await prisma.pilotoGameEvent.create({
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
    return NextResponse.json(toAdminRecord(row), { status: 201 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Error al crear.";
    if (msg.includes("Unique constraint")) {
      return NextResponse.json({ error: "El slug ya existe." }, { status: 409 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
