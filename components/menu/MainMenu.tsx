"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";

function LogOutIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M18 9l3 3m0 0-3 3m3-3H9"
      />
    </svg>
  );
}

const itemClass =
  "flex min-h-11 w-full items-center justify-center rounded-lg border border-white/20 bg-black/40 px-4 text-center text-sm font-medium text-white outline-none transition-colors hover:border-white/35 hover:bg-black/55 focus-visible:border-white/45 focus-visible:ring-2 focus-visible:ring-white/20";

const lockedItemClass =
  "flex min-h-11 w-full cursor-not-allowed flex-col items-center justify-center gap-0.5 rounded-lg border border-white/10 bg-black/20 px-4 py-2 text-center select-none pointer-events-none";

export function MainMenu({
  userLabel,
  isAdmin = false,
}: {
  userLabel: string;
  isAdmin?: boolean;
}) {
  const salirAlInicio = () =>
    void signOut({ callbackUrl: "/", redirect: true });

  return (
    <div className="relative flex min-h-dvh flex-col bg-[#0a0a0a]">
      <div className="flex flex-1 flex-col items-center justify-center px-4 pb-20 pt-8">
        <h1 className="mb-10 text-center text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          Oslyn
        </h1>
        <nav
          className="flex w-full max-w-xs flex-col gap-3"
          aria-label="Menú principal"
        >
          <Link
            href="/piloto"
            className={`${itemClass} bg-white text-zinc-900 hover:bg-zinc-100`}
          >
            Piloto
          </Link>

          <div
            className={lockedItemClass}
            aria-disabled="true"
            aria-label="Campaña, próximamente. No disponible."
            role="group"
          >
            <span className="text-sm font-medium text-zinc-500">Campaña</span>
            <span className="text-xs text-zinc-600">Próximamente</span>
          </div>

          <div
            className={lockedItemClass}
            aria-disabled="true"
            aria-label="Multijugador, próximamente. No disponible."
            role="group"
          >
            <span className="text-sm font-medium text-zinc-500">Multijugador</span>
            <span className="text-xs text-zinc-600">Próximamente</span>
          </div>

          <Link href="/opciones" className={itemClass}>
            Opciones
          </Link>

          {isAdmin && (
            <Link href="/event-manager" className={itemClass}>
              Event Manager
            </Link>
          )}

          <button
            type="button"
            onClick={salirAlInicio}
            className={itemClass}
          >
            Salir
          </button>
        </nav>
      </div>

      <footer className="pointer-events-auto absolute bottom-0 left-0 right-0 flex items-center gap-3 border-t border-white/10 bg-black/30 px-4 py-3 backdrop-blur-sm">
        <button
          type="button"
          onClick={salirAlInicio}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/20 text-zinc-300 transition-colors hover:border-white/35 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/25"
          aria-label="Cerrar sesión"
        >
          <LogOutIcon className="h-5 w-5" />
        </button>
        <p className="min-w-0 flex-1 truncate text-sm text-zinc-400" title={userLabel}>
          {userLabel}
        </p>
      </footer>
    </div>
  );
}
