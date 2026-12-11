"use client";

import { useEffect } from "react";

/**
 * The root layout renders <html lang="sr"> for every route; English routes correct it after
 * hydration so screen readers pick the right voice. (A server-side lang needs separate root
 * layouts per locale.)
 */
export function HtmlLang({ lang }: { lang: string }) {
  useEffect(() => {
    const root = document.documentElement;
    const previous = root.lang;
    root.lang = lang;
    return () => {
      root.lang = previous;
    };
  }, [lang]);
  return null;
}
