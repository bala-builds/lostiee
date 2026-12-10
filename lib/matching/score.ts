import type { Item, MatchScore } from "@/lib/types";
import { imageSimilarity } from "./image";
import { textSimilarity, sharedTokens } from "./text";
import { haversine, distanceScore, timeScore, humanDistance, humanGap } from "./geo";
import { colorName as colourName } from "./colors";

export const MATCH_THRESHOLD = 0.62;

/**
 * One fused confidence score. The three signals are multiplied into a single
 * number, never shown apart, because a split score invites the reader to
 * cherry-pick the flattering one.
 */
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
  const sameColour = colourName(colourA.r, colourA.g, colourA.b) === colourName(colourB.r, colourB.g, colourB.b);
  const colourBonus = sameColour ? 0.18 : 0;
  const text = Math.min(1, descSim * 0.75 + categoryBonus + colourBonus);

  const meters = haversine(lost, found);
  const hours = (new Date(found.occurredAt).getTime() - new Date(lost.occurredAt).getTime()) / 36e5;
  const spacetime = 0.58 * distanceScore(meters) + 0.42 * timeScore(hours);

  // Two different photos of the same object rarely hash alike, so the photo
  // carries less than the words and the place/time story.
  let total = 0.32 * img + 0.30 * text + 0.38 * spacetime;
  if (lost.category !== found.category) total *= 0.55;
  // a found item that predates the loss is a weak story
  if (hours < -2) total *= 0.7;

  const evidence: string[] = [];
  if (lost.category === found.category) {
    evidence.push(`Both logged as a ${lost.category.replace("-", " ")}`);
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

  return {
    total: Math.max(0, Math.min(1, total)),
    image: img,
    text,
    spacetime,
    evidence,
    blocked: false,
  };
}

export function rankMatches(lost: Item, foundItems: Item[], corpus: string[]) {
  return foundItems
    .map((f) => ({ found: f, score: scorePair(lost, f, corpus) }))
    .sort((a, b) => b.score.total - a.score.total);
}
