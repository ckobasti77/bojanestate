import type { Metadata } from "next";
import Link from "next/link";
import { RootShell } from "@/components/sites/auravozdovac/RootShell";

export const metadata: Metadata = { title: "404 | Aura Voždovac", robots: { index: false } };

export default function GlobalNotFound() {
  return (
    <RootShell lang="sr">
      <main className="flex min-h-svh flex-1 flex-col items-center justify-center gap-6 bg-aura-paper px-6 text-center text-aura-ink">
        <p className="font-aura-display text-aura-4xl font-semibold">404</p>
        <p className="text-aura-lg text-aura-ink-muted">Stranica nije pronađena. / Page not found.</p>
        <div className="flex gap-6 text-aura-md">
          <Link href="/" className="underline underline-offset-4">Početna</Link>
          <Link href="/en" className="underline underline-offset-4">Home (EN)</Link>
        </div>
      </main>
    </RootShell>
  );
}
