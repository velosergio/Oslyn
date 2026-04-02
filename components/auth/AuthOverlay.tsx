"use client";

import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Mode = "login" | "register";

function Spinner({ className }: { className?: string }) {
  return (
    <svg
      className={`animate-spin motion-reduce:animate-none ${className ?? ""}`}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

export function AuthOverlay() {
  const router = useRouter();
  const [entered, setEntered] = useState(false);
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setEntered(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      if (inner) cancelAnimationFrame(inner);
    };
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (res?.error) {
        setError("Correo o contraseña incorrectos.");
        return;
      }
      router.push("/menu");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name: name || undefined }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "No se pudo registrar.");
        return;
      }
      const sign = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (sign?.error) {
        setError("Cuenta creada; intenta iniciar sesión manualmente.");
        setMode("login");
        return;
      }
      router.push("/menu");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className={`absolute inset-0 z-10 flex items-center justify-center overflow-y-auto bg-black/55 p-4 backdrop-blur-sm transition-opacity duration-500 ease-out motion-reduce:transition-none ${
        entered ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      }`}
      role="dialog"
      aria-label="Autenticación"
      aria-modal="true"
    >
      <div
        className={`relative w-full max-w-sm rounded-xl border border-white/15 bg-zinc-950/90 p-6 text-white shadow-xl transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:opacity-100 ${
          entered
            ? "translate-y-0 scale-100 opacity-100"
            : "translate-y-5 scale-[0.97] opacity-0"
        }`}
      >
        {loading ? (
          <div
            className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 rounded-xl bg-zinc-950/85 backdrop-blur-sm"
            role="status"
            aria-live="polite"
          >
            <Spinner className="h-9 w-9 text-white" />
            <span className="text-sm text-zinc-300">
              {mode === "login" ? "Iniciando sesión…" : "Creando cuenta…"}
            </span>
            <span className="sr-only">
              {mode === "login"
                ? "Iniciando sesión, espera un momento"
                : "Creando tu cuenta, espera un momento"}
            </span>
          </div>
        ) : null}

        <h2 className="mb-4 text-center text-lg font-semibold tracking-tight">
          {mode === "login" ? "Entrar a Oslyn" : "Crear cuenta"}
        </h2>

        {mode === "login" ? (
          <form
            onSubmit={handleLogin}
            className="flex flex-col gap-3"
            aria-busy={loading}
          >
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-zinc-400">Correo</span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                disabled={loading}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-11 rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-base text-white outline-none focus:border-white/40 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-zinc-400">Contraseña</span>
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                disabled={loading}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-11 rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-base text-white outline-none focus:border-white/40 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </label>
            {error ? (
              <p className="text-center text-sm text-red-400" role="alert">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={loading}
              className="min-h-11 rounded-lg bg-white px-4 font-medium text-zinc-900 disabled:opacity-50"
            >
              Ingresar
            </button>
            <div className="flex flex-col gap-2 text-center text-sm">
              <button
                type="button"
                disabled={loading}
                className="text-zinc-400 underline underline-offset-2 hover:text-white disabled:pointer-events-none disabled:opacity-40"
                onClick={() => {
                  setMode("register");
                  setError(null);
                }}
              >
                Registrarse
              </button>
              <Link
                href="/forgot-password"
                className={`text-zinc-400 underline underline-offset-2 hover:text-white ${loading ? "pointer-events-none opacity-40" : ""}`}
                tabIndex={loading ? -1 : undefined}
                aria-disabled={loading}
              >
                Olvidé mi contraseña
              </Link>
            </div>
          </form>
        ) : (
          <form
            onSubmit={handleRegister}
            className="flex flex-col gap-3"
            aria-busy={loading}
          >
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-zinc-400">Nombre (opcional)</span>
              <input
                name="name"
                type="text"
                autoComplete="name"
                disabled={loading}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-11 rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-base text-white outline-none focus:border-white/40 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-zinc-400">Correo</span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                disabled={loading}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-11 rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-base text-white outline-none focus:border-white/40 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-zinc-400">Contraseña (mín. 8 caracteres)</span>
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                disabled={loading}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-11 rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-base text-white outline-none focus:border-white/40 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </label>
            {error ? (
              <p className="text-center text-sm text-red-400" role="alert">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={loading}
              className="min-h-11 rounded-lg bg-white px-4 font-medium text-zinc-900 disabled:opacity-50"
            >
              Registrarse
            </button>
            <button
              type="button"
              disabled={loading}
              className="text-center text-sm text-zinc-400 underline underline-offset-2 hover:text-white disabled:pointer-events-none disabled:opacity-40"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
            >
              Ya tengo cuenta
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
