"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setErr(data.error ?? "No se pudo enviar la solicitud.");
        return;
      }
      setMsg(data.message ?? "Revisa tu correo si la cuenta existe.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#0a0a0a] px-4 py-12 text-white">
      <div className="w-full max-w-sm rounded-xl border border-white/15 bg-zinc-950/90 p-6">
        <h1 className="mb-4 text-center text-lg font-semibold">
          Recuperar contraseña
        </h1>
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-zinc-400">Correo</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-11 rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-base outline-none focus:border-white/40"
            />
          </label>
          {err ? (
            <p className="text-center text-sm text-red-400" role="alert">
              {err}
            </p>
          ) : null}
          {msg ? (
            <p className="text-center text-sm text-emerald-400">{msg}</p>
          ) : null}
          <button
            type="submit"
            disabled={loading}
            className="min-h-11 rounded-lg bg-white font-medium text-zinc-900 disabled:opacity-50"
          >
            {loading ? "…" : "Enviar enlace"}
          </button>
        </form>
        <p className="mt-4 text-center text-sm">
          <Link href="/" className="text-zinc-400 underline hover:text-white">
            Volver al inicio
          </Link>
        </p>
      </div>
    </main>
  );
}
