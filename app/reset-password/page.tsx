"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

function ResetForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (!token) {
      setErr("Falta el token del enlace.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setErr(data.error ?? "No se pudo actualizar.");
        return;
      }
      router.push("/");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm rounded-xl border border-white/15 bg-zinc-950/90 p-6">
      <h1 className="mb-4 text-center text-lg font-semibold">Nueva contraseña</h1>
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-400">Nueva contraseña (mín. 8)</span>
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="min-h-11 rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-base outline-none focus:border-white/40"
          />
        </label>
        {err ? (
          <p className="text-center text-sm text-red-400" role="alert">
            {err}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={loading}
          className="min-h-11 rounded-lg bg-white font-medium text-zinc-900 disabled:opacity-50"
        >
          {loading ? "…" : "Guardar"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm">
        <Link href="/" className="text-zinc-400 underline hover:text-white">
          Volver al inicio
        </Link>
      </p>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#0a0a0a] px-4 py-12 text-white">
      <Suspense fallback={<p className="text-zinc-400">Cargando…</p>}>
        <ResetForm />
      </Suspense>
    </main>
  );
}
