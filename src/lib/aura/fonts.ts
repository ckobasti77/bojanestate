import { Cormorant_Garamond, Manrope } from "next/font/google";

/**
 * Site faces (docs/design/DESIGN.md). Exposed as CSS variables; the root layout puts both
 * `.variable` classes on <html>, so every page and the viewer share them.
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
