/** Form field recipes shared by EnquireModal and ContactForm (DESIGN.md › Controls). */
export const inputClass =
  "w-full min-h-12 rounded-aura-control border border-aura-ink-faint bg-aura-surface-2 px-4 py-3 text-aura-md text-aura-ink transition-[border-color,background-color] duration-150 placeholder:text-aura-ink-faint hover:border-aura-ink-muted focus-visible:border-aura-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus aria-invalid:border-aura-danger disabled:opacity-50";

export const fieldLabelClass = "text-aura-sm font-medium text-aura-ink-muted";

/** Token checkbox: the native box is drawn with tokens (appearance-none); the tick is a mask of
 *  currentColor in ::after, so no colour literal is needed. Pair with `checkboxLabelClass`. */
export const checkboxClass =
  "peer relative mt-0.5 size-5 shrink-0 cursor-pointer appearance-none rounded-[5px] border border-aura-ink-faint bg-aura-surface-2 text-aura-on-accent transition-[background-color,border-color] duration-150 hover:border-aura-ink-muted checked:border-aura-accent checked:bg-aura-accent after:absolute after:inset-0 after:bg-current after:opacity-0 after:[mask:var(--aura-tick)_center/14px_no-repeat] checked:after:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus disabled:cursor-not-allowed disabled:opacity-50";
