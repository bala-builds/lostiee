import type { Attempt, Claim, Item, Match, WatchNotice } from "@/lib/models";

/**
 * Everything the board can do with its rows.
 *
 * The screens never talk to a database directly: they call the functions in
 * `board-repository`, which hands the work to one of these stores. The browser
 * store talks to the server over HTTP, the server store talks to Postgres, and
 * the memory store backs the tests and any render that happens before a
 * database is reachable. Same calls, three places the rows can live.
 */
export interface BoardStore {
  putItem(item: Item): Promise<void>;
  deleteItem(id: string): Promise<void>;
  getItem(id: string): Promise<Item | undefined>;
  listItems(): Promise<Item[]>;

  putMatch(match: Match): Promise<void>;
  deleteMatch(id: string): Promise<void>;
  getMatch(id: string): Promise<Match | undefined>;
  listMatches(): Promise<Match[]>;

  putClaim(claim: Claim): Promise<void>;
  getClaim(id: string): Promise<Claim | undefined>;
  listClaims(): Promise<Claim[]>;

  putAttempt(attempt: Attempt): Promise<void>;
  listAttempts(): Promise<Attempt[]>;

  putNotice(notice: WatchNotice): Promise<void>;
  listNotices(): Promise<WatchNotice[]>;
  markNoticeRead(id: string): Promise<void>;

  getMeta(key: string): Promise<string | undefined>;
  setMeta(key: string, value: string): Promise<void>;
}

/** One sign-in, as the database keeps it. */
export interface SessionRow {
  id: string;
  name: string;
  handle: string;
  since: string;
}

/** The two calls a sign-in needs, kept apart from the board rows. */
export interface SessionStore {
  createSession(name: string, handle: string): Promise<SessionRow>;
  findSession(id: string): Promise<SessionRow | undefined>;
}

/** Newest first, for the rows a screen shows as a list. */
export function newestFirst<T>(rows: T[], of: (row: T) => string): T[] {
  return [...rows].sort((a, b) => +new Date(of(b)) - +new Date(of(a)));
}
