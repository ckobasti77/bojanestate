"use client";

import { useSignInWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { api } from "@convex/_generated/api";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { adminBtn, adminCard, adminInput, Field } from "./ui";

/** /admin/prijava: email + password. Accounts come only from `admins:create` (CLI). */
export function SignInForm() {
  const { signIn, pending } = useSignInWithUsernamePassword(api.auth);
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const result = await signIn({ username: email.trim().toLowerCase(), password });
    if (result.status === "complete") {
      router.replace("/admin");
      router.refresh();
      return;
    }
    const err = result.userError;
    switch (err.error) {
      case "USER_NOT_FOUND":
      case "INVALID_CREDENTIALS":
      case "PASSWORD_TOO_SHORT":
      case "PASSWORD_TOO_LONG":
      case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
        setError("Pogrešan email ili lozinka.");
        break;
      case "RATE_LIMITED":
        setError(`Previše pokušaja. Pokušajte ponovo za ${Math.ceil(err.retryAfterMs / 1000)} s.`);
        break;
      case "OTHER_ERROR":
        // The visitor sees a generic message; the real cause goes to the console.
        console.error("[prijava] sign-in failed:", err.error, err.cause);
        setError(
          String(err.cause ?? "").includes("NOT_AN_ADMIN")
            ? "Ovaj nalog nema pristup CRM-u."
            : "Prijava trenutno ne radi. Pokušajte ponovo.",
        );
        break;
      default:
        err satisfies never;
        console.error("[prijava] sign-in failed with an unknown result:", err);
        setError("Prijava trenutno ne radi. Pokušajte ponovo.");
    }
  }

  return (
    <form onSubmit={onSubmit} className={`${adminCard} w-full max-w-sm p-6 sm:p-8`}>
      <p className="text-aura-sm text-aura-ink-muted">Aura Voždovac</p>
      <h1 className="mb-6 font-aura-display text-aura-3xl font-semibold text-aura-ink">Prijava u CRM</h1>
      <div className="flex flex-col gap-4">
        <Field label="Email" htmlFor="username">
          <input
            id="username"
            name="username"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={pending}
            className={adminInput}
          />
        </Field>
        <Field label="Lozinka" htmlFor="password">
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={pending}
            className={adminInput}
          />
        </Field>
        {error ? (
          <p role="alert" aria-live="assertive" className="text-aura-sm text-aura-danger">
            {error}
          </p>
        ) : null}
        <button type="submit" disabled={pending} className={`${adminBtn.primary} mt-2 w-full`}>
          {pending ? "Prijavljivanje…" : "Prijavi se"}
        </button>
        <p className="text-aura-xs leading-relaxed text-aura-ink-faint">
          Nalog otvara administrator. Zaboravljena lozinka: zatražite novu privremenu lozinku od administratora.
        </p>
      </div>
    </form>
  );
}
