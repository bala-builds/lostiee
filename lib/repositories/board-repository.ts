import type { Attempt, Claim, Item, Match, WatchNotice } from "@/lib/models";

const DB_NAME = "trace-lostfound";
const VERSION = 2;

type StoreName = "items" | "matches" | "claims" | "attempts" | "notices" | "meta";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const name of ["items", "matches", "claims", "attempts", "notices", "meta"] as StoreName[]) {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: "id" });
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(
  store: StoreName,
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest
): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(store, mode);
    const req = fn(t.objectStore(store));
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error);
    t.oncomplete = () => db.close();
  });
}

/** Insert or replace one report. */
export async function putItem(item: Item) {
  await tx<IDBValidKey>("items", "readwrite", (s) => s.put(item));
}
/** Insert or replace one computed match. */
export async function putMatch(match: Match) {
  await tx<IDBValidKey>("matches", "readwrite", (s) => s.put(match));
}
/** Insert or replace one claim. */
export async function putClaim(claim: Claim) {
  await tx<IDBValidKey>("claims", "readwrite", (s) => s.put(claim));
}
/** Insert or replace one claim attempt. */
export async function putAttempt(attempt: Attempt) {
  await tx<IDBValidKey>("attempts", "readwrite", (s) => s.put(attempt));
}
/** Insert or replace one watchlist notice. */
export async function putNotice(notice: WatchNotice) {
  await tx<IDBValidKey>("notices", "readwrite", (s) => s.put(notice));
}

/** Remove a report. */
export async function deleteItem(id: string) {
  await tx<undefined>("items", "readwrite", (s) => s.delete(id));
}
/** Remove a match. */
export async function deleteMatch(id: string) {
  await tx<undefined>("matches", "readwrite", (s) => s.delete(id));
}

/** One report by id, or undefined. */
export async function getItem(id: string) {
  return tx<Item | undefined>("items", "readonly", (s) => s.get(id));
}
/** One match by id, or undefined. */
export async function getMatch(id: string) {
  return tx<Match | undefined>("matches", "readonly", (s) => s.get(id));
}
/** One claim by id, or undefined. */
export async function getClaim(id: string) {
  return tx<Claim | undefined>("claims", "readonly", (s) => s.get(id));
}

/** Every report on the board. */
export async function listItems(): Promise<Item[]> {
  const all = await tx<Item[]>("items", "readonly", (s) => s.getAll());
  return all.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}
/** Every match on the board. */
export async function listMatches(): Promise<Match[]> {
  const all = await tx<Match[]>("matches", "readonly", (s) => s.getAll());
  return all.sort((a, b) => b.score.total - a.score.total);
}
/** Every claim recorded on this device. */
export async function listClaims(): Promise<Claim[]> {
  const all = await tx<Claim[]>("claims", "readonly", (s) => s.getAll());
  return all.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}
/** Every claim attempt recorded on this device. */
export async function listAttempts(): Promise<Attempt[]> {
  const all = await tx<Attempt[]>("attempts", "readonly", (s) => s.getAll());
  return all.sort((a, b) => +new Date(b.at) - +new Date(a.at));
}

/** Every watchlist notice. */
export async function listNotices(): Promise<WatchNotice[]> {
  const all = await tx<WatchNotice[]>("notices", "readonly", (s) => s.getAll());
  return all.sort((a, b) => +new Date(b.at) - +new Date(a.at));
}
/** Mark one notice as read. */
export async function markNoticeRead(id: string) {
  const row = await tx<WatchNotice | undefined>("notices", "readonly", (s) => s.get(id));
  if (row) await tx<IDBValidKey>("notices", "readwrite", (s) => s.put({ ...row, read: true }));
}

/** A small piece of board metadata, such as the seed flag. */
export async function getMeta(key: string): Promise<string | undefined> {
  const row = await tx<{ id: string; value: string } | undefined>("meta", "readonly", (s) => s.get(key));
  return row?.value;
}
/** Store a small piece of board metadata. */
export async function setMeta(key: string, value: string) {
  await tx<IDBValidKey>("meta", "readwrite", (s) => s.put({ id: key, value }));
}
