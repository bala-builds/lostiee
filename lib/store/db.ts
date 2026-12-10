import type { Attempt, Claim, Item, Match, WatchNotice } from "@/lib/types";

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

async function tx<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(store, mode);
    const req = fn(t.objectStore(store));
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error);
    t.oncomplete = () => db.close();
  });
}

export async function putItem(item: Item) {
  await tx<IDBValidKey>("items", "readwrite", (s) => s.put(item));
}
export async function putMatch(match: Match) {
  await tx<IDBValidKey>("matches", "readwrite", (s) => s.put(match));
}
export async function putClaim(claim: Claim) {
  await tx<IDBValidKey>("claims", "readwrite", (s) => s.put(claim));
}
export async function putAttempt(attempt: Attempt) {
  await tx<IDBValidKey>("attempts", "readwrite", (s) => s.put(attempt));
}
export async function putNotice(notice: WatchNotice) {
  await tx<IDBValidKey>("notices", "readwrite", (s) => s.put(notice));
}

export async function deleteItem(id: string) {
  await tx<undefined>("items", "readwrite", (s) => s.delete(id));
}
export async function deleteMatch(id: string) {
  await tx<undefined>("matches", "readwrite", (s) => s.delete(id));
}

export async function getItem(id: string) {
  return tx<Item | undefined>("items", "readonly", (s) => s.get(id));
}
export async function getMatch(id: string) {
  return tx<Match | undefined>("matches", "readonly", (s) => s.get(id));
}
export async function getClaim(id: string) {
  return tx<Claim | undefined>("claims", "readonly", (s) => s.get(id));
}

export async function listItems(): Promise<Item[]> {
  const all = await tx<Item[]>("items", "readonly", (s) => s.getAll());
  return all.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}
export async function listMatches(): Promise<Match[]> {
  const all = await tx<Match[]>("matches", "readonly", (s) => s.getAll());
  return all.sort((a, b) => b.score.total - a.score.total);
}
export async function listClaims(): Promise<Claim[]> {
  const all = await tx<Claim[]>("claims", "readonly", (s) => s.getAll());
  return all.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}
export async function listAttempts(): Promise<Attempt[]> {
  const all = await tx<Attempt[]>("attempts", "readonly", (s) => s.getAll());
  return all.sort((a, b) => +new Date(b.at) - +new Date(a.at));
}

export async function listNotices(): Promise<WatchNotice[]> {
  const all = await tx<WatchNotice[]>("notices", "readonly", (s) => s.getAll());
  return all.sort((a, b) => +new Date(b.at) - +new Date(a.at));
}
export async function markNoticeRead(id: string) {
  const row = await tx<WatchNotice | undefined>("notices", "readonly", (s) => s.get(id));
  if (row) await tx<IDBValidKey>("notices", "readwrite", (s) => s.put({ ...row, read: true }));
}

export async function getMeta(key: string): Promise<string | undefined> {
  const row = await tx<{ id: string; value: string } | undefined>("meta", "readonly", (s) => s.get(key));
  return row?.value;
}
export async function setMeta(key: string, value: string) {
  await tx<IDBValidKey>("meta", "readwrite", (s) => s.put({ id: key, value }));
}
