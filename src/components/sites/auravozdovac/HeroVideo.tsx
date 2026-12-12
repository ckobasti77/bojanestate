"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { dictionary } from "@/lib/aura/dictionary";
import type { Locale } from "@/lib/aura/nav";
import { cn } from "@/lib/utils";

type HeroVideoProps = {
  locale: Locale;
  /** One source for every width, or a desktop (md+) / mobile pair. */
  src: string | { desktop: string; mobile: string };
  poster?: string;
  /** Classes for the <video> element(s); they fill the nearest positioned parent. */
  className?: string;
  /** Classes for the pause / play button (position it from the hero). */
  controlClassName?: string;
  /** Wrap the video(s) in `data-intro-media` (PageIntro: fade + scale) so the pause control stays readable at once. */
  intro?: boolean;
};

/**
 * Muted looping hero video with a pause / play control (a loop needs one). Under
 * prefers-reduced-motion it does not autoplay: the first frame (or poster) shows until played.
 */
export function HeroVideo({ locale, src, poster, className, controlClassName, intro = false }: HeroVideoProps) {
  const t = dictionary[locale].chrome;
  const refs = useRef<(HTMLVideoElement | null)[]>([]);
  const [playing, setPlaying] = useState(true);
  // Desktop/mobile pair: only the video that matches the viewport gets a src, so
  // the other one is never downloaded. Unknown until mounted (no src on the server).
  const [isDesktop, setIsDesktop] = useState<boolean | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 48rem)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      refs.current.forEach((v) => v?.pause());
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sync the control with the paused video
      setPlaying(false);
    }
  }, []);

  function toggle() {
    const next = !playing;
    refs.current.forEach((v) => {
      if (!v) return;
      if (next) void v.play().catch(() => undefined);
      else v.pause();
    });
    setPlaying(next);
  }

  const common = { autoPlay: playing, muted: true, loop: true, playsInline: true, poster, "aria-hidden": true } as const;
  const base = "absolute inset-0 size-full object-cover";

  const videos =
    typeof src === "string" ? (
      <video ref={(el) => { refs.current[0] = el; }} src={src} {...common} className={cn(base, className)} />
    ) : (
      <>
        <video ref={(el) => { refs.current[0] = el; }} src={isDesktop === true ? src.desktop : undefined} {...common} className={cn(base, "hidden md:block", className)} />
        <video ref={(el) => { refs.current[1] = el; }} src={isDesktop === false ? src.mobile : undefined} {...common} className={cn(base, "md:hidden", className)} />
      </>
    );

  return (
    <>
      {intro ? (
        <div data-intro-media className="absolute inset-0">
          {videos}
        </div>
      ) : (
        videos
      )}
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? t.pauseVideo : t.playVideo}
        aria-pressed={!playing}
        className={cn(
          "z-10 grid size-11 place-items-center rounded-full border border-aura-line-strong bg-aura-glass text-aura-ink backdrop-blur-[18px] transition-[background-color,transform] duration-150 hover:bg-aura-raised active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus",
          controlClassName,
        )}
      >
        {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
      </button>
    </>
  );
}
