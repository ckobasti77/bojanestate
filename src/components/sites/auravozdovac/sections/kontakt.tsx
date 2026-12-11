import { dictionary } from "@/lib/aura/dictionary";
import type { Locale } from "@/lib/aura/nav";
import { display, h3, label, lead } from "@/lib/aura/ui";
import { ContactForm } from "../ContactForm";
import { PageIntro } from "../PageIntro";
import { Reveal } from "../Reveal";

const addressLines = ["Gostivarska 32/21,", "11010 Voždovac"];
const phones = [
  { text: "+381 61 20 30 600", href: "tel:+381612030600" },
  { text: "+381 64 3133 336", href: "tel:+381643133336" },
  { text: "+381 62 340 947", href: "tel:+38162340947" },
];
const emails = ["nekretnine@fineliving.rs", "office@fineliving.rs", "finansije@fineliving.rs"];

const valueLink =
  "w-fit rounded-sm transition-colors duration-150 hover:text-aura-accent-hi focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus";

export function KontaktSections({ locale }: { locale: Locale }) {
  const t = dictionary[locale].kontakt;

  return (
    <>
      <PageIntro className="pt-16 lg:pt-18">
        <div className="aura-container grid grid-cols-1 py-12 md:py-16 lg:py-20 gap-x-8 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-16">
          <div>
            <h1 data-intro className={`${display} text-balance`}>
              {t.titleLine1} {t.titleLine2}
            </h1>
            <p data-intro className={`${lead} mt-6 max-w-[40ch]`}>
              {t.intro}
            </p>
            <dl data-intro className="mt-10 lg:mt-14">
              <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 border-t border-aura-line py-5">
                <dt className={label}>{t.address}</dt>
                <dd className="text-aura-md text-aura-ink">
                  {addressLines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </dd>
              </div>
              <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 border-t border-aura-line py-5">
                <dt className={label}>{t.phone}</dt>
                <dd className="flex flex-col gap-1 text-aura-md text-aura-ink">
                  {phones.map((p) => (
                    <a key={p.href} href={p.href} className={`${valueLink} num`}>
                      {p.text}
                    </a>
                  ))}
                </dd>
              </div>
              <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 border-y border-aura-line py-5">
                <dt className={label}>{t.email}</dt>
                <dd className="flex flex-col gap-1 text-aura-md text-aura-ink">
                  {emails.map((e) => (
                    <a key={e} href={`mailto:${e}`} className={`${valueLink} break-all`}>
                      {e}
                    </a>
                  ))}
                </dd>
              </div>
            </dl>
          </div>
          <div
            data-intro
            className="rounded-aura-panel border border-aura-line bg-aura-surface p-6 lg:p-10"
          >
            <h2 className={`${h3} mb-6 lg:mb-8`}>{t.formTitle}</h2>
            <ContactForm locale={locale} />
          </div>
        </div>
      </PageIntro>

      <section className="aura-light bg-aura-paper">
        <Reveal>
          <picture>
            <source media="(min-width: 768px)" srcSet="/sites/auravozdovac/images/slika-kontakt.jpg" />
            <img
              src="/sites/auravozdovac/images/kontatk-page.jpg"
              alt={t.photoAlt}
              loading="lazy"
              decoding="async"
              className="block aspect-[4/5] w-full object-cover object-[50%_51%] md:aspect-[16/9] md:object-center mix-blend-multiply"
            />
          </picture>
        </Reveal>
      </section>
    </>
  );
}
