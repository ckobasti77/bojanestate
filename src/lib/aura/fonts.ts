import { Cormorant_Garamond, Manrope } from "next/font/google";

/**
 * Redesign faces (docs/design/DESIGN.md). Exposed as CSS variables only; the viewer
 * wrapper applies both `.variable` classes, so the rest of the site keeps Nunito.
 */
export const auraDisplay = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600"],
  variable: "--font-cormorant",
  display: "swap",
});

export const auraUi = Manrope({
  subsets: ["latin", "latin-ext"],
  variable: "--font-manrope",
  display: "swap",
});

export const auraFontVariables = `${auraDisplay.variable} ${auraUi.variable}`;
