import { auth } from "@/auth";
import { pilotoGameEventsListSchema } from "@/lib/piloto/events/event-zod";
import { pilotoGameEventRowToDTO } from "@/lib/piloto/events/prisma-mapper";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const rows = await prisma.pilotoGameEvent.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { slug: "asc" }],
  });
  const list = rows.map(pilotoGameEventRowToDTO);
  const parsed = pilotoGameEventsListSchema.safeParse(list);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inconsistentes en eventos." }, { status: 500 });
  }

  return NextResponse.json(parsed.data);
}
