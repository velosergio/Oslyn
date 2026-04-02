import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Oslyn",
  description: "Estrategia — Oslyn",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-dvh bg-[#0a0a0a] text-zinc-100">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
