/**
 * Shared class recipes for the site (docs/design/DESIGN.md › Controls, › Site › Type).
 * Every page builds from these so the primary action, headings and labels read the same everywhere.
 * Inside an `.aura-light` band the same recipes flip with the tokens.
 */

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus";

/** Primary: copper fill, one per view. */
export const btnPrimary = `inline-flex min-h-11 items-center justify-center gap-2 rounded-aura-control bg-aura-accent px-6 text-aura-md font-semibold text-aura-on-accent transition-[background-color,transform] duration-150 ease-out hover:bg-aura-accent-hi active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${focus}`;

/** Secondary: hairline outline, ink text. */
export const btnSecondary = `inline-flex min-h-11 items-center justify-center gap-2 rounded-aura-control border border-aura-line-strong px-6 text-aura-md font-semibold text-aura-ink transition-[background-color,border-color,transform] duration-150 ease-out hover:border-aura-ink hover:bg-aura-surface-2 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 ${focus}`;

/** Round icon button (carousel, close). 44px hit target. */
export const btnIcon = `inline-grid size-11 place-items-center rounded-full border border-aura-line-strong text-aura-ink transition-[background-color,border-color,color,transform] duration-150 ease-out hover:border-aura-ink hover:bg-aura-surface-2 active:scale-95 disabled:pointer-events-none disabled:opacity-40 ${focus}`;

/** Inline text link: ink text, copper hairline underline (decoration, never copper text). */
export const textLink = `text-aura-ink underline decoration-aura-accent decoration-1 underline-offset-4 transition-[text-decoration-thickness] duration-150 hover:decoration-2 ${focus} rounded-sm`;

/** Headings: Cormorant 600, sentence case, untracked. */
export const display = "font-aura-display text-aura-7xl font-semibold text-aura-ink";
export const h2 = "font-aura-display text-aura-5xl font-semibold text-aura-ink";
export const h3 = "font-aura-display text-aura-3xl font-semibold text-aura-ink leading-tight";

/** Figures (stats): Cormorant, tabular. */
export const figure = "num font-aura-display font-semibold text-aura-ink leading-none";

/** Body copy. */
export const lead = "text-aura-lg leading-relaxed text-aura-ink-muted";
export const body = "text-aura-md leading-relaxed text-aura-ink-muted";

/** Labels, captions: body face, one step smaller, sentence case, untracked. */
export const label = "text-aura-sm text-aura-ink-muted";
