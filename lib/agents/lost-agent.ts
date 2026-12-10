import type { LostView } from "@/lib/models/agents";

/** What the Lost Agent is told it may do. */
export const LOST_RULES = "Lost Agent only sees what the owner reported.";

/**
 * The owner's brief for the Lost Agent.
 *
 * Kept to what the owner actually wrote: the agent never learns the finder's
 * private answers, so it cannot leak them.
 */
export function lostBrief(lost: LostView): string {
  return `OWNER'S REPORT (Lost Agent)
title: ${lost.title}
details: ${lost.description}
place and time: ${lost.place}, ${lost.when}`;
}
