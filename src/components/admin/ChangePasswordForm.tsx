"use client";

import { api } from "@convex/_generated/api";
import { useMutation, useQuery } from "convex/react";
import { useState, type FormEvent } from "react";
import { Panel } from "./motion";
import { adminBtn, adminCard, adminInput, Field, adminCheckbox } from "./ui";

/** Change the signed-in admin's password (also the forced step after a temporary password). */
export function ChangePasswordForm({ forced = false }: { forced?: boolean }) {
  const me = useQuery(api.admins.me);
  const changePassword = useMutation(api.auth.changePassword);
  const confirmChanged = useMutation(api.admins.confirmPasswordChanged);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [signOutOthers, setSignOutOthers] = useState(true);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (next !== repeat) {
      setMessage({ ok: false, text: "Nove lozinke se ne poklapaju." });
      return;
    }
    setPending(true);
    try {
      const result = await changePassword({
        currentPassword: current,
        newPassword: next,
        signOutOtherSessions: signOutOthers,
      });
      if (result.success) {
        await confirmChanged({});
        setCurrent("");
        setNext("");
        setRepeat("");
        setMessage({ ok: true, text: "Lozinka je promenjena." });
        return;
      }
      const err = result.userError;
      switch (err.error) {
        case "NOT_LOGGED_IN":
          setMessage({ ok: false, text: "Niste prijavljeni." });
          break;
        case "INVALID_CREDENTIALS":
          setMessage({ ok: false, text: "Trenutna lozinka nije tačna." });
          break;
        case "PASSWORD_TOO_SHORT":
          setMessage({ ok: false, text: `Lozinka mora imati bar ${err.minimumLength} znakova.` });
          break;
        case "PASSWORD_TOO_LONG":
          setMessage({ ok: false, text: `Lozinka može imati najviše ${err.maximumLength} znakova.` });
          break;
        case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
          setMessage({ ok: false, text: "Lozinka ne sme počinjati ni završavati se razmakom." });
          break;
        case "PASSWORD_TOO_COMMON":
          setMessage({ ok: false, text: "Ova lozinka je previše česta. Izaberite drugu." });
          break;
        case "RATE_LIMITED":
          setMessage({ ok: false, text: `Previše pokušaja. Pokušajte za ${Math.ceil(err.retryAfterMs / 1000)} s.` });
          break;
        default:
          err satisfies never;
          setMessage({ ok: false, text: "Promena nije uspela. Pokušajte ponovo." });
      }
    } catch {
      setMessage({ ok: false, text: "Promena nije uspela. Pokušajte ponovo." });
    } finally {
      setPending(false);
    }
  }

  return (
    <Panel as="form" onSubmit={onSubmit} className={`${adminCard} flex w-full max-w-md flex-col gap-4 p-6`}>
      {forced ? (
        <div>
          <h2 className="text-aura-lg font-semibold text-aura-ink">Postavite svoju lozinku</h2>
          <p className="mt-1 text-aura-sm text-aura-ink-muted">
            Prijavili ste se privremenom lozinkom. Pre nastavka izaberite novu (bar 8 znakova).
          </p>
        </div>
      ) : null}
      {/* Lets password managers know which login to update. */}
      <input type="email" name="username" autoComplete="username" value={me?.email ?? ""} readOnly hidden />
      <Field label="Trenutna lozinka" htmlFor="current-password">
        <input
          id="current-password"
          type="password"
          autoComplete="current-password"
          required
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          disabled={pending}
          className={adminInput}
        />
      </Field>
      <Field label="Nova lozinka" htmlFor="new-password" hint="Najmanje 8 znakova, ne previše česta.">
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={next}
          onChange={(e) => setNext(e.target.value)}
          disabled={pending}
          className={adminInput}
        />
      </Field>
      <Field label="Ponovite novu lozinku" htmlFor="repeat-password">
        <input
          id="repeat-password"
          type="password"
          autoComplete="new-password"
          required
          value={repeat}
          onChange={(e) => setRepeat(e.target.value)}
          disabled={pending}
          className={adminInput}
        />
      </Field>
      <label className="flex items-center gap-2 text-aura-sm text-aura-ink-muted">
        <input
          type="checkbox"
          checked={signOutOthers}
          onChange={(e) => setSignOutOthers(e.target.checked)}
          className={adminCheckbox}
        />
        Odjavi me sa ostalih uređaja
      </label>
      {message ? (
        <p
          role={message.ok ? "status" : "alert"}
          aria-live={message.ok ? "polite" : "assertive"}
          className={message.ok ? "text-aura-sm text-aura-ink" : "text-aura-sm text-aura-danger"}>
          {message.text}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className={`${adminBtn.primary} self-start`}>
        {pending ? "Čuvanje…" : "Promeni lozinku"}
      </button>
    </Panel>
  );
}
