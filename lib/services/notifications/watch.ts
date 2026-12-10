import type { WatchNotice } from "@/lib/models/notice";

/** What a notice needs: who lost what, and which match woke it. */
export interface NoticeInput {
  id: string;
  lostId: string;
  foundId: string;
  matchId: string;
  lostTitle: string;
  foundTitle: string;
  at: string;
}

/**
 * Build the watchlist notice a find raises for an owner.
 *
 * Unread by construction: a notice exists to be noticed, and the board marks it
 * read when the owner opens it.
 */
export function watchNotice(input: NoticeInput): WatchNotice {
  return {
    id: input.id,
    lostId: input.lostId,
    foundId: input.foundId,
    matchId: input.matchId,
    lostTitle: input.lostTitle,
    foundTitle: input.foundTitle,
    at: input.at,
    read: false,
  };
}
