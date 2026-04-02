import { NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  email: z.string().email(),
});

function baseUrl() {
  return (
    process.env.AUTH_URL ??
    process.env.NEXTAUTH_URL ??
    "http://localhost:3000"
  ).replace(/\/$/, "");
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Correo inválido" }, { status: 400 });
  }

  const { email } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email } });

  // Respuesta genérica para no filtrar si el correo existe
  const okResponse = () =>
    NextResponse.json({
      ok: true,
      message: "Si el correo existe, recibirás instrucciones.",
    });

  if (!user) {
    return okResponse();
  }

  const raw = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(raw).digest("hex");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
  await prisma.passwordResetToken.create({
    data: { tokenHash, userId: user.id, expiresAt },
  });

  const url = `${baseUrl()}/reset-password?token=${raw}`;

  if (process.env.NODE_ENV === "development" && !process.env.SMTP_HOST) {
    console.info("[Oslyn] Enlace de restablecimiento:", url);
  }

  // Aquí podrías enviar el correo con nodemailer/resend si configuras SMTP
  return okResponse();
}
