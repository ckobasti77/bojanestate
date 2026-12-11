import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * An icon file from public/…/icons drawn as a mask, so its colour is the token in
 * `currentColor` (copper by default) whatever colour the SVG file itself carries.
 */
export function AuraIcon({ src, className }: { src: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("aura-icon size-10 text-aura-accent", className)}
      style={{ "--aura-icon": `url("${src}")` } as CSSProperties}
    />
  );
}
