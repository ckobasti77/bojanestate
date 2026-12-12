"use client";

import type { RefObject } from "react";
import type { WordPresetName } from "@/lib/aura/motion";
import { useGSAP } from "@/lib/aura/gsap";
import { replayWords } from "@/lib/aura/text-reveal";

type WordReplayOptions = {
  /** Replay only while true (e.g. the drawer is open). Each false → true transition replays. */
  active?: boolean;
  /** Extra values that should trigger a new replay (e.g. the floor a sheet shows). */
  deps?: readonly unknown[];
  preset?: WordPresetName | "auto";
  /** Which elements inside the container count as lines. Default: every text-reveal candidate. */
  selector?: string;
  maxLines?: number;
};

/**
 * Word-by-word replay for chrome the site-wide pass skips (dialogs, sheets, the drawer, the
 * viewer). Runs in useGSAP's layout effect, so the words are split and hidden before the browser
 * paints the newly opened content; cleanup restores the text nodes. Reduced motion: nothing.
 */
export function useWordReplay(
  ref: RefObject<HTMLElement | null>,
  { active = true, deps = [], preset = "chrome", selector, maxLines }: WordReplayOptions = {},
) {
  useGSAP(
    () => {
      const el = ref.current;
      if (!active || !el) return;
      const replay = replayWords(el, { preset, selector, maxLines });
      return () => replay?.revert();
    },
    { dependencies: [active, ...deps], revertOnUpdate: true },
  );
}
