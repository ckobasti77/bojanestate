"use client";

import { useMutation } from "convex/react";
import { useId, useRef, useState } from "react";
import { Pin, PinOff, Pencil, Trash2 } from "lucide-react";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";
import { errorMessage, formatRelative } from "@/lib/admin/labels";
import { Panel, useLiveFade } from "../motion";
import { adminBtn, adminCard, adminTextarea, Field, Skeleton, adminCheckbox } from "../ui";
import type { NoteRow } from "./types";

function NoteItem({ note }: { note: NoteRow }) {
  const edit = useMutation(api.notes.edit);
  const remove = useMutation(api.notes.remove);
  const setPinned = useMutation(api.notes.setPinned);
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(note.body);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="py-3" data-live-row="">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <p className="text-aura-xs text-aura-ink-muted">
          <span className="font-medium text-aura-ink">{note.authorName}</span> · {formatRelative(note._creationTime)}
          {note.editedAt ? " · izmenjeno" : ""}
          {note.pinned ? " · zakačeno" : ""}
        </p>
        <div className="flex items-center">
          <button
            type="button"
            className={adminBtn.icon}
            disabled={busy}
            aria-label={note.pinned ? "Otkači belešku" : "Zakači belešku"}
            title={note.pinned ? "Otkači" : "Zakači"}
            onClick={() => void run(() => setPinned({ id: note._id as Id<"notes">, pinned: !note.pinned }))}
          >
            {note.pinned ? <PinOff className="size-4" aria-hidden="true" /> : <Pin className="size-4" aria-hidden="true" />}
          </button>
          {note.mine ? (
            <>
              <button
                type="button"
                className={adminBtn.icon}
                disabled={busy}
                aria-label="Izmeni belešku"
                title="Izmeni"
                onClick={() => {
                  setBody(note.body);
                  setEditing(true);
                }}
              >
                <Pencil className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className={adminBtn.icon}
                disabled={busy}
                aria-label="Obriši belešku"
                title="Obriši"
                onClick={() => {
                  if (confirm("Obrisati ovu belešku?")) void run(() => remove({ id: note._id }));
                }}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </>
          ) : null}
        </div>
      </div>
      {editing ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!body.trim()) return;
            void run(() => edit({ id: note._id, body: body.trim() })).then((ok) => ok && setEditing(false));
          }}
        >
          <textarea className={adminTextarea} value={body} onChange={(e) => setBody(e.target.value)} maxLength={8000} aria-label="Tekst beleške" />
          <div className="flex gap-2">
            <button type="submit" className={adminBtn.primary} disabled={busy || !body.trim()}>
              Sačuvaj
            </button>
            <button type="button" className={adminBtn.secondary} disabled={busy} onClick={() => setEditing(false)}>
              Otkaži
            </button>
          </div>
        </form>
      ) : (
        <p className="whitespace-pre-wrap break-words text-aura-sm text-aura-ink">{note.body}</p>
      )}
      {error ? (
        <p role="alert" aria-live="assertive" className="mt-1 text-aura-xs text-aura-danger">
          {error}
        </p>
      ) : null}
    </li>
  );
}

export function NotesCard({ leadId, notes }: { leadId: Id<"leads">; notes: NoteRow[] | undefined }) {
  const uid = useId();
  const listRef = useRef<HTMLUListElement>(null);
  useLiveFade(listRef, notes ? notes.map((n) => n._id).join(",") : "");
  const add = useMutation(api.notes.add);
  const [body, setBody] = useState("");
  const [pinned, setPinned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await add({ leadId, body: body.trim(), pinned });
      setBody("");
      setPinned(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel className={`${adminCard} p-4`} aria-labelledby={`${uid}-h`}>
      <h2 id={`${uid}-h`} className="mb-3 text-aura-md font-semibold text-aura-ink">
        Beleške
      </h2>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <Field label="Nova beleška" htmlFor={`${uid}-b`} error={error}>
          <textarea id={`${uid}-b`} className={adminTextarea} value={body} onChange={(e) => setBody(e.target.value)} maxLength={8000} />
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex min-h-10 items-center gap-2.5 text-aura-sm text-aura-ink">
            <input type="checkbox" className={adminCheckbox} checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
            Zakači
          </label>
          <button type="submit" className={adminBtn.primary} disabled={busy || !body.trim()}>
            Dodaj belešku
          </button>
        </div>
      </form>
      {notes === undefined ? (
        <Skeleton className="mt-4 h-16 w-full" />
      ) : notes.length === 0 ? (
        <p className="mt-4 text-aura-sm text-aura-ink-muted">Još nema beleški.</p>
      ) : (
        <ul ref={listRef} data-reveal="off" className="mt-3 divide-y divide-aura-line border-t border-aura-line">
          {notes.map((n) => (
            <NoteItem key={n._id} note={n} />
          ))}
        </ul>
      )}
    </Panel>
  );
}
