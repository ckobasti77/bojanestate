"use client";

import { useEffect, useRef, useState } from "react";
import { adminBtn, adminTextarea, Field } from "@/components/admin/ui";
import { useWordReplay } from "@/hooks/useWordReplay";
import { gsap, useGSAP } from "@/lib/aura/gsap";
import { MOTION_OK, UI_MOTION } from "@/lib/aura/motion";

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
  const titleRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    return () => {
      if (el) gsap.killTweensOf(el);
    };
  }, []);

  const empty = reason.trim() === "";

  // Opens with panelIn (opacity + small rise); the heading, then the rest of the copy, arrive
  // word by word (the global pass skips dialogs). Fields are usable from the first frame.
  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: UI_MOTION.panelIn.duration, ease: UI_MOTION.panelIn.ease, clearProps: "opacity,transform" },
        );
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
  useWordReplay(titleRef, { preset: "heading" });
  useWordReplay(bodyRef, { preset: "chrome" });

  // Closes with panelOut, then tells the parent (which unmounts the dialog). Once only.
  function close(after: () => void) {
    if (closing) return;
    setClosing(true);
    const el = ref.current;
    if (!el || !window.matchMedia(MOTION_OK).matches) {
      after();
      return;
    }
    gsap.to(el, {
      opacity: 0,
      y: 8,
      duration: UI_MOTION.panelOut.duration,
      ease: UI_MOTION.panelOut.ease,
      onComplete: after,
    });
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="lost-reason-title"
      onCancel={(e) => {
        e.preventDefault();
        close(onCancel);
      }}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-aura-panel border border-aura-line-strong bg-aura-raised p-5 text-aura-ink backdrop:bg-black/60"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setTouched(true);
          if (!empty) close(() => onConfirm(reason.trim()));
        }}
        className="flex flex-col gap-4"
      >
        <div ref={titleRef}>
          <h2 id="lost-reason-title" className="text-aura-lg font-semibold">
            Premesti u „Izgubljen“
          </h2>
        </div>
        <div ref={bodyRef} className="flex flex-col gap-4">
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
            <button type="button" className={adminBtn.secondary} onClick={() => close(onCancel)}>
              Otkaži
            </button>
            <button type="submit" className={adminBtn.primary}>
              Sačuvaj
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
