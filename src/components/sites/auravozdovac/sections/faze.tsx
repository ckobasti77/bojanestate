import { dictionary } from "@/lib/aura/dictionary";
import { ICONS, IMG, VIDEO, type Locale } from "@/lib/aura/nav";
import { body, display, figure, h3, label, lead } from "@/lib/aura/ui";
import { cn } from "@/lib/utils";
import { AuraIcon } from "../AuraIcon";
import { HeroVideo } from "../HeroVideo";
import { PageIntro } from "../PageIntro";
import { Reveal } from "../Reveal";

const prvaFazaGallery = [
  { key: "dnevna1", src: `${IMG}/stan-dnevna-soba-aura.png` },
  { key: "trpezarija1", src: `${IMG}/interior-9.jpg` },
  { key: "kupatilo", src: `${IMG}/interior-11.jpg` },
  { key: "spavaca1", src: `${IMG}/interior-4.jpg` },
  { key: "dnevni", src: `${IMG}/interior-3.jpg` },
  { key: "trpezarija2", src: `${IMG}/interior-2.jpg` },
  { key: "spavaca2", src: `${IMG}/interior-1.jpg` },
] as const;

/** SVG icons are masked; the PNG icons are opaque copper-on-green, so they are keyed to copper via blend modes. */
function AmenityIcon({ src }: { src: string }) {
  const cls = "size-12 md:size-14";
  if (src.endsWith(".svg")) return <AuraIcon src={src} className={cls} />;
  return (
    <span aria-hidden="true" className={cn("relative isolate block mix-blend-screen", cls)}>
      <img src={src} alt="" loading="lazy" className="size-full object-contain grayscale contrast-[4]" />
      <span className="absolute inset-0 bg-aura-accent mix-blend-multiply" />
    </span>
  );
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-aura-focus";

export function FazeSections({ locale }: { locale: Locale }) {
  const d = dictionary[locale];
  // Dictionary keeps the source's /video/... paths; rewrite to the local prefix.
  const desktopVideo = `${VIDEO}${d.fazeVideo.desktopSrc.replace("/video/", "/")}`;
  const mobileVideo = `${VIDEO}${d.fazeVideo.mobileSrc.replace("/video/", "/")}`;

  const phases = [
    { label: d.faze.faza1.label, src: `${IMG}/prva-faza-icon.png`, current: true },
    { label: d.faze.faza2.label, src: `${IMG}/perspektiva.jpg`, current: false },
    { label: d.faze.faza3.label, src: `${IMG}/gallery-aura2.jpg`, current: false },
  ];

  const amenities = [
    {
      key: "office",
      figure: "4",
      icon: `${IMG}/ikonica-poslovni-prostor.png`,
      image: `${IMG}/office-aura.jpg`,
      text: d.poslovni.office,
    },
    {
      key: "ostava",
      figure: null,
      icon: `${IMG}/IKONICA-OSTAVE.png`,
      image: `${IMG}/ostave-aura.jpg`,
      text: d.poslovni.ostava,
    },
    {
      key: "garaza",
      figure: "103",
      icon: `${ICONS}/parking.svg`,
      image: `${IMG}/aura-garaze-parking-mesta.jpg`,
      text: d.poslovni.garaza,
    },
    {
      key: "punjaci",
      figure: "18",
      icon: `${IMG}/charger-icon.png`,
      image: `${IMG}/elektricni-punjaci-garaze.jpg`,
      text: d.poslovni.punjaci,
    },
  ];

  return (
    <>
      {/* HERO VIDEO */}
      <PageIntro
        id="video"
        className="relative isolate min-h-svh w-full overflow-hidden bg-aura-paper md:min-h-[min(100svh,56vw)]"
      >
        <div data-intro-media className="absolute inset-0">
          <HeroVideo
            locale={locale}
            src={{ desktop: desktopVideo, mobile: mobileVideo }}
            poster={`${IMG}/faze-video-thumbnail.jpg`}
            controlClassName="absolute bottom-24 right-5 sm:right-7"
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-aura-scrim to-transparent"
        />
        <div className="aura-container absolute inset-x-0 bottom-0 pb-10 md:pb-14 lg:pb-16">
          <h1 data-intro className={`${display} pr-16`}>
            {d.faze.sectionTitle}
          </h1>
        </div>
      </PageIntro>

      {/* PHASES */}
      <section className="aura-section bg-aura-paper">
        <div className="aura-container">
          <Reveal
            stagger
            className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-[repeat(3,minmax(0,1fr))] sm:gap-x-8 sm:overflow-visible sm:px-0 lg:gap-x-16 [&::-webkit-scrollbar]:hidden"
          >
            {phases.map((p) => (
              <figure
                key={p.label}
                className="w-[78%] shrink-0 snap-start sm:w-auto"
              >
                <div className="relative aspect-square overflow-hidden bg-aura-surface">
                  <img
                    src={p.src}
                    alt={p.current ? p.label : ""}
                    loading="lazy"
                    className={cn(
                      "absolute inset-0 size-full object-cover",
                      !p.current && "scale-110 opacity-50 blur-[6px]",
                    )}
                  />
                  {!p.current && (
                    <p className="absolute inset-0 grid place-items-center font-aura-display text-aura-2xl font-semibold text-aura-ink">
                      {d.faze.soon}
                    </p>
                  )}
                </div>
                <figcaption className="mt-4">
                  <p className={p.current ? `${label} !text-aura-ink` : label}>{p.label}</p>
                  {p.current && (
                    <span aria-hidden="true" className="mt-3 block h-px w-12 bg-aura-accent" />
                  )}
                </figcaption>
              </figure>
            ))}
          </Reveal>
        </div>
      </section>

      {/* 71 + INTERIORS */}
      <section className="aura-light aura-section overflow-hidden bg-aura-paper">
        <div className="aura-container grid grid-cols-1 gap-x-8 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-16">
          <Reveal className="flex flex-col items-start">
            <AuraIcon src={`${ICONS}/units.svg`} className="size-12 md:size-14" />
            <p className={`${figure} mt-6 text-[5.5rem] md:text-[clamp(6rem,12vw,10rem)]`}>71</p>
            <p className={`${label} mt-4 whitespace-pre-line`}>
              {d.prvaFaza.unitsLabel}
            </p>
            <p className={`${lead} mt-10 max-w-[48ch]`}>{d.faze.sectionDescription}</p>
          </Reveal>
          <Reveal className="min-w-0">
            <div
              tabIndex={0}
              role="group"
              aria-label={d.faze.sectionTitle}
              className={cn(
                "-mr-5 flex snap-x snap-mandatory gap-4 overflow-x-auto pr-5 [scrollbar-width:none] md:-mr-8 md:pr-8 lg:-mr-12 lg:pr-12 [&::-webkit-scrollbar]:hidden",
                focusRing,
              )}
            >
              {prvaFazaGallery.map((item) => (
                <img
                  key={item.key}
                  src={item.src}
                  alt={d.prvaFaza.gallery[item.key]}
                  loading="lazy"
                  draggable={false}
                  className="aspect-[4/5] w-[72%] shrink-0 snap-start object-cover sm:w-[46%] lg:w-[48%]"
                />
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* AMENITIES */}
      <section className="aura-section bg-aura-paper">
        <div className="aura-container flex flex-col gap-16 md:gap-24">
          {amenities.map((a, i) => (
            <Reveal
              key={a.key}
              className={cn(
                "grid grid-cols-1 items-center gap-x-8 gap-y-8 md:grid-cols-12 lg:gap-x-16",
                i > 0 && "border-t border-aura-line pt-16 md:pt-24",
              )}
            >
              <img
                src={a.image}
                alt={a.text.imageAlt}
                loading="lazy"
                className={cn(
                  "aspect-[4/3] w-full object-cover md:col-span-7",
                  i % 2 === 1 ? "md:order-2" : "md:order-1",
                )}
              />
              <div
                className={cn(
                  "text-left md:col-span-5",
                  i % 2 === 1 ? "md:order-1" : "md:order-2",
                )}
              >
                <div className="flex items-end gap-5">
                  <AmenityIcon src={a.icon} />
                  {a.figure && (
                    <span className={`${figure} text-aura-6xl`}>{a.figure}</span>
                  )}
                </div>
                <h3 className={`${h3} mt-6`}>{a.text.title}</h3>
                <p className={`${body} mt-4 max-w-[44ch]`}>{a.text.description}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
