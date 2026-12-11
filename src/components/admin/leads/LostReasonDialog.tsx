"use client";

import { useEffect, useRef, useState } from "react";
import { adminBtn, adminTextarea, Field } from "@/components/admin/ui";

/** Asks for the required "Razlog gubitka" before a lead is moved to izgubljen. */
export function LostReasonDialog({
  leadName,
  onConfirm,
  onCancel,
}: {
  leadName: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);

  const empty = reason.trim() === "";

  return (
    <dialog
      ref={ref}
      aria-labelledby="lost-reason-title"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-aura-panel border border-aura-line-strong bg-aura-raised p-5 text-aura-ink backdrop:bg-black/60"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          if (!empty) onConfirm(reason.trim());
        }}
        className="flex flex-col gap-4"
      >
        <h2 id="lost-reason-title" className="text-aura-lg font-semibold">
          Premesti u „Izgubljen“
        </h2>
        <Field
          label={`Razlog gubitka (${leadName})`}
          htmlFor="lost-reason"
          error={touched && empty ? "Razlog gubitka je obavezan." : null}
        >
          <textarea
            id="lost-reason"
            autoFocus
            required
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={adminTextarea}
            aria-invalid={touched && empty ? true : undefined}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <button type="button" className={adminBtn.secondary} onClick={onCancel}>
            Otkaži
          </button>
          <button type="submit" className={adminBtn.primary}>
            Sačuvaj
          </button>
        </div>
      </form>
    </dialog>
  );
}
