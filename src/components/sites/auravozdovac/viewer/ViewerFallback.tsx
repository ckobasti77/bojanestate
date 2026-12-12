import { auraFontVariables } from "@/lib/aura/fonts";
import { dictionary } from "@/lib/aura/dictionary";
import type { Locale } from "@/lib/aura/nav";
import { building } from "@/lib/aura/units";
import { stillSrcSet } from "./media";

/**
 * Server-rendered shell shown while the client viewer (which reads the URL) hydrates:
 * same paper, header height and first still, so there is no layout jump or empty frame.
 */
export function ViewerFallback({ locale }: { locale: Locale }) {
  const t = dictionary[locale].viewer;
  const side = building.sides[0];
  return (
    <div data-reveal="off" className={`aura-viewer ${auraFontVariables} relative h-dvh overflow-hidden`}>
      <h1 className="sr-only">{t.title}</h1>
      <div className="h-14 border-b border-aura-line bg-aura-paper" />
      <div className="absolute inset-x-0 bottom-0 top-14 grid place-items-center overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={side.media.poster}
          srcSet={stillSrcSet(side.media.poster)}
          sizes="100vw"
          alt=""
          aria-hidden="true"
          width={side.media.width}
          height={side.media.height}
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <p role="status" className="relative text-aura-md text-aura-ink-muted">
          {t.loading}
        </p>
      </div>
    </div>
  );
}
