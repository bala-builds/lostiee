/**
 * The lighter scorer used by the fifty demo variants: plain words, colour and
 * place, no photos. Kept separate from scorePair so the demo pages stay static
 * and instant, and so this file can be unit tested without a browser.
 */
export interface VariantItem {
  title: string;
  place: string;
  colour: string;
  mark: string;
  contents: string;
}

export interface VariantQuery {
  text: string;
  place: string;
  colour: string;
}

/** How much each signal counts in the demo scorer; they add up to one. */
export const VARIANT_WEIGHTS = { description: 0.4, colour: 0.2, place: 0.25, kind: 0.15 } as const;

/** Shared words between two strings, with a capped ratio. */
export function overlap(a: string, b: string): { hits: string[]; ratio: number } {
  const words = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3);
  const set = new Set(words(b));
  const hits = words(a).filter((w) => set.has(w));
  return { hits, ratio: hits.length === 0 ? 0 : Math.min(1, hits.length / 3) };
}

/** Score a demo listing against a demo query, with the reasons. */
export function scoreVariantMatch(item: VariantItem, q: VariantQuery): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;

  const o = overlap(q.text, `${item.title} ${item.mark} ${item.contents}`);
  score += o.ratio * VARIANT_WEIGHTS.description;
  if (o.ratio > 0) reasons.push(`Description overlaps on ${o.hits.slice(0, 3).join(", ")}`);

  const colourHit =
    q.colour.trim().length > 1 && item.colour.toLowerCase().includes(q.colour.trim().toLowerCase());
  score += colourHit ? VARIANT_WEIGHTS.colour : 0;
  if (colourHit) reasons.push(`Colour matches (${item.colour})`);

  const placeHit = q.place === item.place;
  score += placeHit ? VARIANT_WEIGHTS.place : 0;
  if (placeHit) reasons.push(`Same place: ${item.place}`);

  const kindHit = q.text.toLowerCase().includes(item.title.toLowerCase().split(" ").slice(-1)[0]);
  score += kindHit ? VARIANT_WEIGHTS.kind : 0;
  if (kindHit) reasons.push("Same kind of item");

  if (reasons.length === 0) reasons.push("No strong signal yet, only a place or a colour would help");

  return { score: Math.round(Math.min(0.97, score) * 100), reasons };
}
