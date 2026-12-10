import type { FoundView } from "@/lib/models/agents";

/** What the Found Agent is told it may do. */
export const FOUND_RULES =
  "Found Agent only sees what the finder recorded, including details the owner never published.";

/**
 * The finder's brief for the Found Agent.
 *
 * It gets the count of held-back answers, never their text, so the agent can
 * say that something is being held without saying what.
 */
export function foundBrief(found: FoundView): string {
  return `FINDER'S REPORT (Found Agent)
title: ${found.title}
details: ${found.description}
place and time: ${found.place}, ${found.when}
private answers recorded by the finder: ${found.privateCount}`;
}
