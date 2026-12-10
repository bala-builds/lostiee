import type { Attempt, Claim, Item, Match, WatchNotice } from "@/lib/models";
import { memoryStore } from "@/lib/repositories/memory-store";
import { httpStore } from "@/lib/repositories/http-store";
import type { BoardStore } from "@/lib/repositories/store";

/**
 * The board, as every screen calls it.
 *
 * In a browser the rows live on the server, so each call is one request. On the
 * server, or in a test, there is nothing to fetch yet and the in-memory board
 * answers instead. Keeping the choice here means no screen has to know where
 * the rows are kept, and the whole app reads the same as it did when every row
 * sat in this browser.
 */
function store(): BoardStore {
  return typeof window === "undefined" ? memoryStore : httpStore;
}

/** Insert or replace one report. */
export async function putItem(item: Item) {
  await store().putItem(item);
}
/** Insert or replace one computed match. */
export async function putMatch(match: Match) {
  await store().putMatch(match);
}
/** Insert or replace one claim. */
export async function putClaim(claim: Claim) {
  await store().putClaim(claim);
}
/** Insert or replace one claim attempt. */
export async function putAttempt(attempt: Attempt) {
  await store().putAttempt(attempt);
}
/** Insert or replace one watchlist notice. */
export async function putNotice(notice: WatchNotice) {
  await store().putNotice(notice);
}

/** Remove a report. */
export async function deleteItem(id: string) {
  await store().deleteItem(id);
}
/** Remove a match. */
export async function deleteMatch(id: string) {
  await store().deleteMatch(id);
}

/** One report by id, or undefined. */
export async function getItem(id: string) {
  return store().getItem(id);
}
/** One match by id, or undefined. */
export async function getMatch(id: string) {
  return store().getMatch(id);
}
/** One claim by id, or undefined. */
export async function getClaim(id: string) {
  return store().getClaim(id);
}

/** Every report on the board. */
export async function listItems(): Promise<Item[]> {
  return store().listItems();
}
/** Every match on the board. */
export async function listMatches(): Promise<Match[]> {
  return store().listMatches();
}
/** Every claim recorded on this board. */
export async function listClaims(): Promise<Claim[]> {
  return store().listClaims();
}
/** Every claim attempt recorded on this board. */
export async function listAttempts(): Promise<Attempt[]> {
  return store().listAttempts();
}
/** Every watchlist notice. */
export async function listNotices(): Promise<WatchNotice[]> {
  return store().listNotices();
}
/** Mark one notice as read. */
export async function markNoticeRead(id: string) {
  await store().markNoticeRead(id);
}

/** A small piece of board metadata, such as the seed flag. */
export async function getMeta(key: string): Promise<string | undefined> {
  return store().getMeta(key);
}
/** Store a small piece of board metadata. */
export async function setMeta(key: string, value: string) {
  await store().setMeta(key, value);
}
