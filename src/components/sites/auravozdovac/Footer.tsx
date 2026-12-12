import Link from "next/link";
import { dictionary } from "@/lib/aura/dictionary";
import { IMG, homeHref, type Locale } from "@/lib/aura/nav";
import { label } from "@/lib/aura/ui";
import { Reveal } from "./Reveal";

const instagramPath =
  "M224.1 141c-63.6 0-114.9 51.3-114.9 114.9s51.3 114.9 114.9 114.9S339 319.5 339 255.9 287.7 141 224.1 141zm0 189.6c-41.1 0-74.7-33.5-74.7-74.7s33.5-74.7 74.7-74.7 74.7 33.5 74.7 74.7-33.6 74.7-74.7 74.7zm146.4-194.3c0 14.9-12 26.8-26.8 26.8-14.9 0-26.8-12-26.8-26.8s12-26.8 26.8-26.8 26.8 12 26.8 26.8zm76.1 27.2c-1.7-35.9-9.9-67.7-36.2-93.9-26.2-26.2-58-34.4-93.9-36.2-37-2.1-147.9-2.1-184.9 0-35.8 1.7-67.6 9.9-93.9 36.1s-34.4 58-36.2 93.9c-2.1 37-2.1 147.9 0 184.9 1.7 35.9 9.9 67.7 36.2 93.9s58 34.4 93.9 36.2c37 2.1 147.9 2.1 184.9 0 35.9-1.7 67.7-9.9 93.9-36.2 26.2-26.2 34.4-58 36.2-93.9 2.1-37 2.1-147.9 0-184.8zM398.8 388c-7.8 19.6-22.9 34.7-42.6 42.6-29.5 11.7-99.5 9-132.1 9s-102.7 2.6-132.1-9c-19.6-7.8-34.7-22.9-42.6-42.6-11.7-29.5-9-99.5-9-132.1s-2.6-102.7 9-132.1c7.8-19.6 22.9-34.7 42.6-42.6 29.5-11.7 99.5-9 132.1-9s102.7-2.6 132.1 9c19.6 7.8 34.7 22.9 42.6 42.6 11.7 29.5 9 99.5 9 132.1s2.7 102.7-9 132.1z";
const facebookPath =
  "M279.14 288l14.22-92.66h-88.91v-60.13c0-25.35 12.42-50.06 52.24-50.06h40.42V6.26S260.43 0 225.36 0c-73.22 0-121.08 44.38-121.08 124.72v70.62H22.89V288h81.39v224h100.17V288z";
const youtubePath =
  "M549.655 124.083c-6.281-23.65-24.787-42.276-48.284-48.597C458.781 64 288 64 288 64S117.22 64 74.629 75.486c-23.497 6.322-42.003 24.947-48.284 48.597-11.412 42.867-11.412 132.305-11.412 132.305s0 89.438 11.412 132.305c6.281 23.65 24.787 41.5 48.284 47.821C117.22 448 288 448 288 448s170.78 0 213.371-11.486c23.497-6.321 42.003-24.171 48.284-47.821 11.412-42.867 11.412-132.305 11.412-132.305s0-89.438-11.412-132.305zm-317.51 213.508V175.185l142.739 81.205-142.739 81.201z";

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aura-focus";
const socialClass = `grid size-11 place-items-center rounded-full border border-aura-line-strong text-aura-ink-muted transition-[background-color,border-color,color] duration-150 hover:border-aura-accent hover:bg-aura-accent hover:text-aura-on-accent ${focus}`;
const contactLinkClass = `w-fit rounded-sm text-aura-md text-aura-ink transition-colors duration-150 hover:text-aura-accent-hi ${focus}`;
const colTitle = `${label} mb-5`;

function SocialIcon({ viewBox, path }: { viewBox: string; path: string }) {
  return (
    <svg fill="currentColor" viewBox={viewBox} height="18" width="18" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <path d={path} />
    </svg>
  );
}

/** Site footer (DESIGN.md › Site › Footer): a graphite mast, the logo over three columns, then the legal line. */
export function Footer({ locale }: { locale: Locale }) {
  const dict = dictionary[locale];
  const d = dict.footer;
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-aura-line bg-aura-paper text-aura-ink">
      <Reveal stagger y={12} className="aura-container grid grid-cols-1 gap-12 pt-16 pb-12 sm:grid-cols-2 lg:pt-24 lg:pb-16 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <Link className={`inline-flex rounded-aura-control ${focus}`} href={homeHref(locale)}>
            <img
              alt="Aura Logo"
              loading="lazy"
              width={220}
              height={80}
              decoding="async"
              className="h-auto w-44 lg:w-52"
              src={`${IMG}/big-aura-logo.svg`}
            />
          </Link>
        </div>
        <div>
          <h2 className={colTitle}>{d.links.location}</h2>
          <p className="text-aura-md text-aura-ink">{d.hoursTitle}</p>
          <p className="num mt-1 text-aura-md text-aura-ink-muted">{d.hoursLine}</p>
        </div>
        <div>
          <h2 className={colTitle}>{d.contactTitle}</h2>
          <div className="flex flex-col gap-3">
            <a href="tel:+381612030600" className={`${contactLinkClass} num`}>
              +381 61 20 30 600
            </a>
            <a href="tel:+381643133336" className={`${contactLinkClass} num`}>
              +381 64 3133 336
            </a>
            <a href="mailto:nekretnine@fineliving.rs" className={contactLinkClass}>
              nekretnine@fineliving.rs
            </a>
            <a
              href="https://maps.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className={`${contactLinkClass} mt-2 leading-relaxed text-aura-ink-muted`}
            >
              {d.address} <br />
              {d.addressCity}
            </a>
          </div>
        </div>
        <div>
          <h2 className={colTitle}>{d.followTitle}</h2>
          <div className="flex gap-3" role="group" aria-label={dict.chrome.social}>
            <a
              href="https://www.instagram.com/aura.vozdovac/"
              target="_blank"
              rel="noopener noreferrer"
              className={socialClass}
              aria-label="Instagram"
            >
              <SocialIcon viewBox="0 0 448 512" path={instagramPath} />
            </a>
            <a href="#" className={socialClass} aria-label="Facebook">
              <SocialIcon viewBox="0 0 320 512" path={facebookPath} />
            </a>
            <a href="#" className={socialClass} aria-label="YouTube">
              <SocialIcon viewBox="0 0 576 512" path={youtubePath} />
            </a>
          </div>
        </div>
      </Reveal>
      <div className="border-t border-aura-line">
        <div className="aura-container flex flex-col gap-1 py-6 text-aura-sm text-aura-ink-faint sm:flex-row sm:justify-between">
          <p>
            © {year} Aura Voždovac. {d.rights}
          </p>
          <p>
            {d.designedBy}
            <a
              href="https://onreman.com/"
              target="_blank"
              rel="noopener noreferrer"
              className={`rounded-sm text-aura-ink-muted underline decoration-aura-line-strong underline-offset-4 transition-colors duration-150 hover:text-aura-ink ${focus}`}
            >
              Onreman
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
