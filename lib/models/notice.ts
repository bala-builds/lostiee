/** A lost report on the watchlist that a later find matched. */
export interface WatchNotice {
  id: string;
  lostId: string;
  foundId: string;
  matchId: string;
  lostTitle: string;
  foundTitle: string;
  at: string;
  read: boolean;
}
