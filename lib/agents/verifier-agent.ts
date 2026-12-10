import type { ScoreView } from "@/lib/models/agents";

/** What the Verifier Agent is told it may do. */
export const VERIFIER_RULES = `Verifier Agent compares the two and decides what must be checked before handover. It must never print a private detail the finder recorded, and it must never tell the claimant which answers were right.`;

/** The scoring brief, so the Verifier can justify the number it was given. */
export function verifierBrief(score: ScoreView): string {
  return `FUSED SCORE
confidence: ${Math.round(score.total * 100)} percent
evidence: ${score.evidence.join(" | ")}`;
}
