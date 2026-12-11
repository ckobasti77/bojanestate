import { dictionary } from "@/lib/aura/dictionary";
import { ICONS, IMG, VIDEO, type Locale } from "@/lib/aura/nav";
import { Counter } from "../Counter";
import { GalleryCarousel } from "../GalleryCarousel";
import { AuraIcon } from "../AuraIcon";
import { HeroVideo } from "../HeroVideo";
import { PageIntro } from "../PageIntro";
import { Reveal } from "../Reveal";
import { btnPrimary, body, display, figure, h2, label, lead } from "@/lib/aura/ui";

const whyImages = [
  { src: `${IMG}/gallery-aura-eksterijer.jpg`, cls: "col-span-2 md:col-span-1 md:row-span-2 aspect-4/3 md:aspect-auto" },
  { src: `${IMG}/gallery-aura2.jpg`, cls: "aspect-square md:aspect-4/3" },
  { src: `${IMG}/gallery-aura3.jpg`, cls: "aspect-square md:aspect-4/3" },
  { src: `${IMG}/gallery-aura4.jpg`, cls: "col-span-2 aspect-16/9" },
];

const whyStats = [
  { icon: "building.svg", value: 3, suffix: "", labelKey: "stat1Label" as const },
  { icon: "units.svg", value: 200, suffix: "+", labelKey: "stat2Label" as const },
  { icon: "parking.svg", value: 300, suffix: "+", labelKey: "stat3Label" as const },
];

export function HomeSections({ locale }: { locale: Locale }) {
  const d = dictionary[locale];
  const heroCta = locale === "en" ? "/en/location" : "/lokacija";
  const contactCta = locale === "en" ? "/en/contact" : "/kontakt";

  return (
    <>
      {/* Hero */}
      <PageIntro className="relative flex min-h-svh items-end overflow-hidden bg-aura-paper">
        <div data-intro-media className="absolute inset-0">
          <HeroVideo
            locale={locale}
            src={`${VIDEO}/vozdovac-aura.mp4`}
            controlClassName="absolute bottom-24 right-5 sm:right-7"
          />
          <div className="absolute inset-0 bg-linear-to-t from-aura-paper/90 via-aura-paper/30 to-transparent" />
          <div className="absolute inset-0 bg-linear-to-r from-aura-paper/70 via-aura-paper/10 to-transparent lg:via-transparent" />
        </div>
        <div className="aura-container relative pb-16 pt-32 lg:pb-24">
          <h1 data-intro className={`${display} max-w-3xl`}>
            {d.hero.label}
          </h1>
          <p data-intro className="mt-4 text-aura-lg text-aura-ink">
            {d.hero.location}
          </p>
          <div data-intro className="mt-8">
            <a href={heroCta} className={btnPrimary}>
              {d.hero.cta}
            </a>
          </div>
        </div>
      </PageIntro>

      {/* O projektu */}
      <section className="aura-light aura-section bg-aura-paper">
        <Reveal className="aura-container grid gap-x-8 gap-y-8 lg:grid-cols-12 lg:gap-x-16">
          <h2 className={`${h2} lg:col-span-5`}>{d.hero.title}</h2>
          <div className="max-w-[65ch] space-y-6 lg:col-span-7">
            <p className={lead}>{d.hero.description}</p>
            <p className={body}>{d.hero.description2}</p>
          </div>
        </Reveal>
      </section>

      {/* Zašto Aura? */}
      <section className="aura-section bg-aura-paper">
        <div className="aura-container">
          <Reveal className="max-w-[65ch]">
            <h2 className={h2}>{d.why.title}</h2>
            <p className={`${lead} mt-6`}>{d.why.description}</p>
          </Reveal>
          <Reveal className="mt-12 grid grid-cols-2 gap-3 md:mt-16 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] md:gap-4">
            {whyImages.map((img, i) => (
              <div key={img.src} className={`relative overflow-hidden ${img.cls}`}>
                <img
                  alt={d.why.imageAlts[i]}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 size-full object-cover"
                  src={img.src}
                />
              </div>
            ))}
          </Reveal>
          <Reveal stagger className="mt-12 grid grid-cols-1 border-t border-aura-line md:mt-16 md:grid-cols-3">
            {whyStats.map((stat, i) => (
              <div
                key={stat.icon}
                className={`flex items-center gap-5 border-b border-aura-line py-8 md:flex-col md:items-start md:gap-6 md:py-12 md:pr-8 ${
                  i > 0 ? "md:border-l md:pl-8" : ""
                } md:border-b-0`}
              >
                <AuraIcon src={`${ICONS}/${stat.icon}`} className="size-10 shrink-0 md:size-12" />
                <div>
                  <p className={`${figure} text-aura-6xl md:text-aura-7xl`}>
                    <Counter value={stat.value} suffix={stat.suffix} locale={locale} delay={i * 150} />
                  </p>
                  <p className={`${label} mt-3`}>{d.why[stat.labelKey]}</p>
                </div>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* Zakažite sastanak */}
      <section className="relative flex min-h-[70svh] items-center overflow-hidden bg-aura-paper">
        <img
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover object-center"
          src={`${IMG}/zakazi-sastanak-aura.jpg`}
        />
        <div className="absolute inset-0 bg-linear-to-r from-aura-paper/90 via-aura-paper/60 to-transparent md:via-aura-paper/30" />
        <Reveal className="aura-container relative py-20">
          <h2 className={`${h2} max-w-xl`}>{d.cta.title}</h2>
          <div className="mt-8">
            <a href={contactCta} className={btnPrimary}>
              {d.cta.label}
            </a>
          </div>
        </Reveal>
      </section>

      {/* Galerija */}
      <section className="aura-light aura-section overflow-hidden bg-aura-paper">
        <div className="aura-container">
          <Reveal className="max-w-[65ch]">
            <h2 className={h2}>{d.gallery.title}</h2>
            <p className={`${lead} mt-6`}>{d.gallery.description}</p>
          </Reveal>
          <div className="mt-12 md:mt-16">
            <GalleryCarousel locale={locale} />
          </div>
        </div>
      </section>
    </>
  );
}
