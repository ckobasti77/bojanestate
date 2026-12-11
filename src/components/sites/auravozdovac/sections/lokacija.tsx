import { dictionary } from "@/lib/aura/dictionary";
import { ICONS, IMG, type Locale } from "@/lib/aura/nav";
import { body, btnSecondary, display, h2, h3, lead } from "@/lib/aura/ui";
import { AuraIcon } from "../AuraIcon";
import { PageIntro } from "../PageIntro";
import { Reveal } from "../Reveal";

type NearbyKey = Exclude<
  keyof (typeof dictionary)["sr"]["lokacija"]["nearby"],
  "title"
>;

type NearbyItem = { key: NearbyKey; icon: string; min: string };

const nearbyLeft: NearbyItem[] = [
  { key: "vrtic", icon: "igraliste.svg", min: "3 min" },
  { key: "kafic", icon: "kafic.svg", min: "3 min" },
  { key: "bolnica", icon: "bolnica.svg", min: "5 min" },
  { key: "market", icon: "market.svg", min: "2 min" },
  { key: "saobracajni", icon: "fakultet.svg", min: "5 min" },
];

const nearbyRight: NearbyItem[] = [
  { key: "skola", icon: "skola.svg", min: "7 min" },
  { key: "suma", icon: "suma.svg", min: "8 min" },
  { key: "visoka", icon: "fakultet.svg", min: "8 min" },
  { key: "fon", icon: "fakultet.svg", min: "9 min" },
  { key: "fpn", icon: "fakultet.svg", min: "9 min" },
];

const nearby: NearbyItem[] = [...nearbyLeft, ...nearbyRight];

const cards = [
  { src: `${IMG}/vrtici-skole-aura.jpg`, labelKey: "skole" as const },
  { src: `${IMG}/lokacija-banjicka.jpg`, labelKey: "suma" as const },
  { src: `${IMG}/lokacija-trzni.jpg`, labelKey: "trzni" as const },
];

const MAPS_HREF = "https://www.google.com/maps/search/Tro%C5%A1arina+Vo%C5%BEdovac+Beograd";

export function LokacijaSections({ locale }: { locale: Locale }) {
  const d = dictionary[locale].lokacija;

  return (
    <>
      {/* HERO */}
      <PageIntro className="relative isolate flex min-h-[32rem] items-end overflow-hidden bg-aura-paper h-[min(100svh,56vw)] max-lg:h-[85svh]">
        <div data-intro-media className="absolute inset-0 -z-10">
          <img
            alt={d.hero.alt}
            className="size-full object-cover object-center"
            src={`${IMG}/aura-vozdovac-lokacija.jpg`}
            loading="eager"
            fetchPriority="high"
          />
          <div className="absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-aura-paper/90 via-aura-paper/50 to-transparent" />
        </div>
        <div className="aura-container pb-12 lg:pb-20">
          <h1 data-intro className={display}>
            {d.title}
          </h1>
        </div>
      </PageIntro>

      {/* MAP + U BLIZINI */}
      <section className="aura-section bg-aura-paper">
        <div className="aura-container grid grid-cols-1 gap-x-8 gap-y-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-x-16">
          <Reveal className="flex flex-col items-start gap-6">
            <div className="w-full border border-aura-line">
              <img
                src={`${IMG}/mapa-lokacije-aura.png`}
                alt={d.map.alt}
                loading="lazy"
                className="block h-auto w-full"
              />
            </div>
            <a href={MAPS_HREF} target="_blank" rel="noopener noreferrer" className={btnSecondary}>
              {d.map.showGoogle}
            </a>
          </Reveal>

          <div>
            <Reveal>
              <h2 className={h2}>{d.nearby.title}</h2>
            </Reveal>
            <Reveal as="ul" stagger className="mt-8 border-t border-aura-line">
              {nearby.map((item) => (
                <li
                  key={item.key}
                  className="flex min-h-14 items-center gap-4 border-b border-aura-line py-2"
                >
                  <AuraIcon src={`${ICONS}/${item.icon}`} className="size-8" />
                  <span className="flex-1 text-aura-md leading-snug text-aura-ink whitespace-pre-line">
                    {d.nearby[item.key].replace(/\n/g, " ")}
                  </span>
                  <span className="num text-aura-md text-aura-ink-muted">{item.min}</span>
                </li>
              ))}
            </Reveal>
          </div>
        </div>
      </section>

      {/* BODY TEXT */}
      <section className="aura-light aura-section bg-aura-paper">
        <div className="aura-container grid grid-cols-1 gap-x-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-x-16">
          <Reveal className="max-w-[65ch]">
            <p className={lead}>{d.description}</p>
          </Reveal>
          <Reveal stagger className="mt-6 flex max-w-[65ch] flex-col gap-6 lg:mt-0">
            <p className={lead}>{d.body1}</p>
            <p className={body}>{d.body2}</p>
          </Reveal>
        </div>
      </section>

      {/* CARDS */}
      <section className="aura-section bg-aura-paper">
        <Reveal
          as="ul"
          stagger
          className="aura-container grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-[repeat(3,minmax(0,1fr))]"
        >
          {cards.map((card) => (
            <li key={card.src} className="flex flex-col gap-4">
              <img
                alt={d.cards[card.labelKey]}
                src={card.src}
                loading="lazy"
                className="aspect-3/4 w-full object-cover"
              />
              <p className={h3}>{d.cards[card.labelKey]}</p>
            </li>
          ))}
        </Reveal>
      </section>
    </>
  );
}
