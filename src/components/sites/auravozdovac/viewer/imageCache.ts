/**
 * Decoded-image cache with a small priority queue, shared by the stage.
 * `load(url)` resolves once the image is decoded (ready to paint without a flash);
 * `prefetch(urls)` queues background loads, nearest-first, at most CONCURRENCY at once.
 */
const CONCURRENCY = 6;

type Entry = { img: HTMLImageElement; promise: Promise<HTMLImageElement>; ready: boolean };

const cache = new Map<string, Entry>();
const queue: string[] = [];
let active = 0;

function start(url: string): Entry {
  const img = new Image();
  img.decoding = "async";
  const entry: Entry = {
    img,
    ready: false,
    promise: new Promise<HTMLImageElement>((resolve, reject) => {
      img.onload = () => {
        img
          .decode()
          .catch(() => undefined)
          .then(() => {
            entry.ready = true;
            resolve(img);
          });
      };
      img.onerror = () => reject(new Error(`image failed: ${url}`));
    }),
  };
  img.src = url;
  cache.set(url, entry);
  return entry;
}

function pump() {
  while (active < CONCURRENCY && queue.length) {
    const url = queue.shift()!;
    if (cache.has(url)) continue;
    active++;
    start(url)
      .promise.catch(() => undefined)
      .finally(() => {
        active--;
        pump();
      });
  }
}

/** Load now (jumps the queue). */
export function load(url: string): Promise<HTMLImageElement> {
  const hit = cache.get(url);
  if (hit) return hit.promise;
  const i = queue.indexOf(url);
  if (i >= 0) queue.splice(i, 1);
  return start(url).promise;
}

/** Already decoded? */
export function getReady(url: string): HTMLImageElement | null {
  const hit = cache.get(url);
  return hit?.ready ? hit.img : null;
}

/** Queue background loads; the given order is the priority (first = soonest). */
export function prefetch(urls: readonly string[]) {
  const fresh = urls.filter((u) => !cache.has(u));
  for (const u of fresh) {
    const i = queue.indexOf(u);
    if (i >= 0) queue.splice(i, 1);
  }
  queue.unshift(...fresh);
  pump();
}

/** Share of the given urls that are decoded, 0–1. */
export function readiness(urls: readonly string[]): number {
  if (!urls.length) return 1;
  let n = 0;
  for (const u of urls) if (cache.get(u)?.ready) n++;
  return n / urls.length;
}

/** True when the browser asks for reduced data use. */
export function prefersSaveData(): boolean {
  if (typeof navigator === "undefined") return false;
  const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !!c?.saveData;
}
