"use client";

import { useRouter } from "next/navigation";
import { dictionary } from "@/lib/aura/dictionary";
import { switchPath, type Locale } from "@/lib/aura/nav";

export function LangSwitcher({ locale, pathname }: { locale: Locale; pathname: string }) {
  const router = useRouter();
  return (
    <div role="group" aria-label={dictionary[locale].chrome.language} className="flex items-center">
      {(["sr", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-current={l === locale ? "true" : undefined}
          onClick={() => router.push(switchPath(pathname, l))}
          className={`grid h-9 min-w-9 place-items-center rounded-aura-control px-2 text-aura-sm transition-colors duration-150 hover:bg-aura-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus ${
            l === locale ? "font-semibold text-aura-ink" : "text-aura-ink-muted hover:text-aura-ink"
          }`}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
