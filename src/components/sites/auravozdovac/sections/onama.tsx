import { dictionary } from "@/lib/aura/dictionary";
import { IMG, type Locale } from "@/lib/aura/nav";
import { body, btnPrimary, display, figure, label, lead } from "@/lib/aura/ui";
import { Counter } from "../Counter";
import { PageIntro } from "../PageIntro";
import { Reveal } from "../Reveal";

export function OnamaSections({ locale }: { locale: Locale }) {
  const d = dictionary[locale].onama;
  const contactCta = locale === "en" ? "/en/contact" : "/kontakt";

  const stats = [
    { value: 5, suffix: "", delay: 0, label1: d.stats.years.label1, label2: d.stats.years.label2 },
    { value: 165, suffix: "", delay: 180, label1: d.stats.units.label1, label2: d.stats.units.label2 },
    { value: 15000, suffix: "+", delay: 360, label1: d.stats.sqm.label1, label2: d.stats.sqm.label2 },
  ];

  return (
    <>
      <PageIntro className="grid grid-cols-1 pt-16 lg:min-h-svh lg:grid-cols-12 lg:pt-18">
        <div className="aura-light flex bg-aura-paper px-5 py-16 md:px-8 md:py-20 lg:col-span-5 lg:items-center lg:px-12 lg:py-24 xl:pl-[max(3rem,calc((100vw-1240px)/2))] xl:pr-16">
          <div className="max-w-[60ch]">
            <h1 data-intro className={display}>
              {d.title}
            </h1>
            <p data-intro className={`${lead} mt-8`}>
              {d.paragraph1}
            </p>
            <p data-intro className={`${body} mt-5`}>
              {d.paragraph2}
            </p>
          </div>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden lg:col-span-7 lg:aspect-auto">
          <img
            data-intro-media
            alt={d.mobileImageAlt}
            src={`${IMG}/investitor-aura-mob.jpg`}
            loading="eager"
            fetchPriority="high"
            className="absolute inset-0 size-full object-cover object-bottom lg:hidden"
          />
          <img
            data-intro-media
            alt={d.mobileImageAlt}
            src={`${IMG}/investitor-aura.jpg`}
            loading="eager"
            fetchPriority="high"
            className="absolute inset-0 hidden size-full object-cover object-[62%_88%] lg:block"
          />
        </div>
      </PageIntro>

      <section className="aura-section bg-aura-paper">
        <div className="aura-container">
          <Reveal
            stagger
            className="grid grid-cols-1 divide-y divide-aura-line border-y border-aura-line md:grid-cols-3 md:divide-x md:divide-y-0"
          >
            {stats.map((stat) => (
              <div key={stat.label2} className="py-10 md:px-8 md:py-12 md:first:pl-0 md:last:pr-0">
                <p className={`${figure} text-aura-7xl`}>
                  <Counter value={stat.value} suffix={stat.suffix} locale={locale} delay={stat.delay} />
                </p>
                <p className={`${label} mt-4`}>
                  {stat.label1} {stat.label2}
                </p>
              </div>
            ))}
          </Reveal>
          <Reveal className="mt-12 md:mt-16">
            <a className={btnPrimary} href={contactCta}>
              {d.cta}
            </a>
          </Reveal>
        </div>
      </section>
    </>
  );
}
