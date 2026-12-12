"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { dictionary } from "@/lib/aura/dictionary";
import { gallerySlides } from "@/lib/aura/gallery";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/aura/gsap";
import { MOTION, MOTION_OK } from "@/lib/aura/motion";
import type { Locale } from "@/lib/aura/nav";
import { btnIcon } from "@/lib/aura/ui";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * "Doživi Auru kroz slike": all 18 renders on one scroll-snap filmstrip (swipe, trackpad,
 * arrow keys when focused), the current frame large with the next one peeking, its caption
 * under the picture, a tabular counter and previous / next buttons.
 */
export function GalleryCarousel({ locale }: { locale: Locale }) {
  const d = dictionary[locale].gallery;
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const total = gallerySlides.length;

  // Slides reveal once, as a staggered group, when the strip first enters the viewport. Only the
  // frames in view animate (the rest are shown at once), so scrolling the strip never replays it.
  useGSAP(
    () => {
      const track = trackRef.current;
      if (!track) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const st = ScrollTrigger.create({
          trigger: track,
          start: MOTION.start,
          once: true,
          onEnter: () => {
            const box = track.getBoundingClientRect();
            const slides = Array.from(track.children) as HTMLElement[];
            const inView = slides.filter((s) => {
              const r = s.getBoundingClientRect();
              return r.right > box.left && r.left < box.right;
            });
            gsap.set(
              slides.filter((s) => !inView.includes(s)),
              { opacity: 1 },
            );
            gsap.fromTo(
              inView,
              { opacity: 0, y: MOTION.y },
              { opacity: 1, y: 0, duration: MOTION.reveal, ease: MOTION.ease, stagger: MOTION.stagger, clearProps: "transform" },
            );
          },
        });
        return () => st.kill();
      });
      return () => mm.revert();
    },
    { scope: trackRef },
  );

  const goTo = useCallback((i: number) => {
    const track = trackRef.current;
    const slide = track?.children[i] as HTMLElement | undefined;
    if (!track || !slide) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({ left: slide.offsetLeft - track.offsetLeft, behavior: reduce ? "auto" : "smooth" });
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const slides = Array.from(track.children) as HTMLElement[];
        let best = 0;
        let bestDist = Infinity;
        slides.forEach((s, i) => {
          const dist = Math.abs(s.offsetLeft - track.offsetLeft - track.scrollLeft);
          if (dist < bestDist) {
            bestDist = dist;
            best = i;
          }
        });
        // At the end of the strip the last frames cannot reach the start edge.
        if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 2) best = slides.length - 1;
        setIndex(best);
      });
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      track.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div role="region" aria-roledescription="carousel" aria-label={d.title}>
      <div
        ref={trackRef}
        data-reveal="group"
        tabIndex={0}
        className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-aura-focus md:-mx-8 md:scroll-px-8 md:gap-6 md:px-8 lg:mx-0 lg:scroll-px-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {gallerySlides.map((slide, i) => (
          <figure
            key={slide.key}
            className="w-[85%] shrink-0 snap-start md:w-[62%] lg:w-[52%]"
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${total}`}
          >
            <div className="relative aspect-4/3 overflow-hidden bg-aura-surface">
              <img
                src={slide.src}
                alt={d.images[slide.key].alt}
                draggable={false}
                loading={i < 2 ? "eager" : "lazy"}
                decoding="async"
                className="absolute inset-0 size-full object-cover"
              />
            </div>
            <figcaption className="mt-3 text-aura-sm text-aura-ink-muted">{d.images[slide.key].label}</figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-8 flex items-center justify-between gap-6 border-t border-aura-line pt-6">
        <p className="num font-aura-display text-aura-2xl font-semibold text-aura-ink" aria-live="polite">
          {pad(index + 1)} <span className="text-aura-ink-faint">/ {pad(total)}</span>
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            aria-label={d.prev}
            disabled={index === 0}
            onClick={() => goTo(Math.max(0, index - 1))}
            className={btnIcon}
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={d.next}
            disabled={index === total - 1}
            onClick={() => goTo(Math.min(total - 1, index + 1))}
            className={btnIcon}
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
