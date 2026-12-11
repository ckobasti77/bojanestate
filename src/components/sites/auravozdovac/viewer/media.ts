/**
 * Which size of the renders the stage loads (DESIGN.md › Mobile viewer › Media).
 * Phones get 1080px-wide variants through the Next image optimizer and every second orbit
 * frame; desktop gets the 1920px originals and every frame. The variant follows the same
 * media query as the viewer layout (DESKTOP_MQ), read straight from matchMedia so it is right
 * on the very first effect, before React has re-rendered after hydration.
 */
import { SIDE_IDS, building, sidesById, type SideId } from "@/lib/aura/units";
import { DESKTOP_MQ } from "./layout";

/** Width served to phones: enough for ~360 CSS px at DPR 3. */
export const PHONE_MEDIA_W = 1080;

let phone: boolean | null = null;

export function isPhoneMedia(): boolean {
  if (phone === null) {
    if (typeof window === "undefined") return false;
    const mq = window.matchMedia(DESKTOP_MQ);
    phone = !mq.matches;
    mq.addEventListener("change", (e) => {
      phone = !e.matches;
    });
  }
  return phone;
}

/** Optimized variant of a remote render (next.config.ts › images.remotePatterns). */
export function optimized(url: string, w: number): string {
  return `/_next/image?url=${encodeURIComponent(url)}&w=${w}&q=75`;
}

/** URL to load for a still or frame on this device. */
export function mediaUrl(url: string): string {
  return isPhoneMedia() ? optimized(url, PHONE_MEDIA_W) : url;
}

/** srcset for the idle still, so the server-rendered <img> already picks the phone size. */
export function stillSrcSet(url: string): string {
  return `${optimized(url, PHONE_MEDIA_W)} ${PHONE_MEDIA_W}w, ${url} 1920w`;
}

/**
 * `sizes` for the still. The <img> is laid out at the media's 1920 CSS px and scaled with a
 * transform, so the real rendered width is unknown to the browser; this tells it what a phone
 * shows (≈ 22rem across), and asks for the full render when zoomed in.
 */
export function stillSizes(zoomedIn: boolean): string {
  return zoomedIn ? "1920px" : "(max-width: 63.99rem) 22rem, 1920px";
}

const orbit = building.orbit;
const sideFrames = new Set<number>(orbit ? SIDE_IDS.map((id) => orbit.sideFrame[id]) : []);

/** Phones skip odd frames (side keyframes always stay); the drawer finds the nearest decoded one. */
export function frameUsable(i: number): boolean {
  return !isPhoneMedia() || i % 2 === 0 || sideFrames.has(i);
}

export function frameUrl(i: number): string {
  return orbit ? mediaUrl(orbit.frames[i]) : "";
}

export function posterUrl(id: SideId): string {
  return mediaUrl(sidesById[id].media.poster);
}
