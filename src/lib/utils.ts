import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// The aura type scale (text-aura-xs … text-aura-7xl) is a font size, not a colour: without this,
// tailwind-merge files it with text-aura-ink and drops one of them.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["aura-xs", "aura-sm", "aura-md", "aura-lg", "aura-xl", "aura-2xl", "aura-3xl", "aura-4xl", "aura-5xl", "aura-6xl", "aura-7xl", "aura-label", "aura-body", "aura-lead"] },
      ],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
