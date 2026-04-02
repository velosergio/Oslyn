import { auth } from "@/auth";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function CampanaPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/");
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-[#0a0a0a] px-4 text-white">
      <h1 className="text-2xl font-semibold tracking-tight">Campaña</h1>
      <p className="max-w-md text-center text-sm text-zinc-400">
        Contenido de campaña en desarrollo.
      </p>
      <Link
        href="/menu"
        className="rounded-lg border border-white/20 bg-black/40 px-4 py-2 text-sm font-medium hover:border-white/35"
      >
        Volver al menú
      </Link>
    </main>
  );
}
