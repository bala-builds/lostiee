import type { Item, MatchScore } from "@/lib/models";
import { imageSimilarity } from "@/lib/services/matching/image";
import { textSimilarity, sharedTokens } from "@/lib/services/matching/text";
import { haversine, distanceScore, timeScore, humanDistance, humanGap } from "@/lib/services/matching/geo";
import { colorName as colourName } from "@/lib/services/matching/colors";

/** The score at which two reports are treated as a match. */
export const MATCH_THRESHOLD = 0.62;

/**
 * One fused confidence score. The three signals are multiplied into a single
 * number, never shown apart, because a split score invites the reader to
 * cherry-pick the flattering one.
 */
/** a wallet, an electronics item. Keeps the evidence line reading like English. */
function article(word: string): string {
  return /^[aeiou]/i.test(word) ? "an" : "a";
}

export function scorePair(lost: Item, found: Item, corpus: string[]): MatchScore {
  const img = imageSimilarity(lost.signature, found.signature);

  const textCorpus = [lost.title, lost.description, found.title, found.description, ...corpus];
  const descSim = textSimilarity(
    `${lost.title} ${lost.description}`,
    `${found.title} ${found.description}`,
    textCorpus
  );
  const categoryBonus = lost.category === found.category ? 0.55 : 0;
  const colourA = lost.signature.palette[0];
  const colourB = found.signature.palette[0];
  const sameColour =
    colourName(colourA.r, colourA.g, colourA.b) === colourName(colourB.r, colourB.g, colourB.b);
  const colourBonus = sameColour ? 0.18 : 0;
  const text = Math.min(1, descSim * 0.75 + categoryBonus + colourBonus);

  const meters = haversine(lost, found);
  const hours = (new Date(found.occurredAt).getTime() - new Date(lost.occurredAt).getTime()) / 36e5;
  const spacetime = 0.58 * distanceScore(meters) + 0.42 * timeScore(hours);

  // What the photo reader saw, when it ran: the same colour, the same brand,
  // the same marks. This is a fourth real signal, not a restatement of the hash.
  const vision = attrSimilarity(lost, found);

  // Two different photos of the same object rarely hash alike, so the photo
  // carries less than the words and the place/time story.
  let total =
    vision === null
      ? 0.32 * img + 0.3 * text + 0.38 * spacetime
      : 0.26 * img + 0.24 * text + 0.32 * spacetime + 0.18 * vision;
  if (lost.category !== found.category) total *= 0.55;
  // a found item that predates the loss is a weak story
  if (hours < -2) total *= 0.7;

  const evidence: string[] = [];
  if (lost.category === found.category) {
    const kind = lost.category.replace("-", " ");
    // "other" is a bucket, not a kind, and it would read as "a other".
    evidence.push(
      kind === "other" ? "Both logged as the same kind of thing" : `Both logged as ${article(kind)} ${kind}`
    );
  }
  const shared = sharedTokens(`${lost.title} ${lost.description}`, `${found.title} ${found.description}`);
  if (shared.length) evidence.push(`Descriptions overlap on ${shared.slice(0, 3).join(", ")}`);
  evidence.push(`Places are ${humanDistance(meters)}`);
  if (hours >= 0) {
    evidence.push(`Found ${humanGap(hours)} after it was reported lost`);
  } else {
    evidence.push(`Found ${humanGap(hours)} before it was reported lost`);
  }
  if (img > 0.55) evidence.push("Photo fingerprints line up");
  if (vision !== null && vision >= 0.5) {
    evidence.push(`The photo reader saw the same ${attrWords(lost, found)}`);
  }

  return {
    total: Math.max(0, Math.min(1, total)),
    image: img,
    text,
    spacetime,
    vision: vision ?? undefined,
    evidence,
    blocked: false,
  };
}

/** Score and rank one report against a list of the other side's reports. */
export function rankMatches(lost: Item, foundItems: Item[], corpus: string[]) {
  return foundItems
    .map((f) => ({ found: f, score: scorePair(lost, f, corpus) }))
    .sort((a, b) => b.score.total - a.score.total);
}

/** 0 to 1 when both reports carry a photo reading, null when either does not. */
function attrSimilarity(lost: Item, found: Item): number | null {
  const a = lost.attrs;
  const b = found.attrs;
  if (!a || !b) return null;

  const colour = a.colour && b.colour ? (colourKey(a.colour) === colourKey(b.colour) ? 1 : 0) : 0;
  const brand =
    a.brand && b.brand ? (a.brand.toLowerCase().trim() === b.brand.toLowerCase().trim() ? 1 : 0) : 0;

  const wa = new Set(
    [...a.marks, a.colour, a.brand]
      .join(" ")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
  const wb = new Set(
    [...b.marks, b.colour, b.brand]
      .join(" ")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
  let shared = 0;
  wa.forEach((w) => {
    if (wb.has(w)) shared += 1;
  });
  const marks = wa.size && wb.size ? shared / Math.min(wa.size, wb.size) : 0;

  return Math.max(0, Math.min(1, 0.45 * colour + 0.25 * brand + 0.3 * marks));
}

const COLOUR_WORDS: Record<string, string> = {
  black: "black",
  dark: "black",
  grey: "grey",
  gray: "grey",
  silver: "grey",
  white: "white",
  cream: "white",
  off: "white",
  blue: "blue",
  navy: "blue",
  red: "red",
  maroon: "red",
  green: "green",
  yellow: "yellow",
  brown: "brown",
  tan: "brown",
  pink: "pink",
  purple: "purple",
  orange: "orange",
};

function colourKey(word: string): string {
  const parts = word
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);
  for (const p of parts) if (COLOUR_WORDS[p]) return COLOUR_WORDS[p];
  return parts[0] ?? "";
}

function attrWords(lost: Item, found: Item): string {
  const a = lost.attrs;
  const b = found.attrs;
  if (!a || !b) return "details";
  if (a.colour && b.colour && colourKey(a.colour) === colourKey(b.colour)) return `${a.colour} colour`;
  if (a.brand && b.brand && a.brand.toLowerCase() === b.brand.toLowerCase()) return "brand";
  return "marks";
}
