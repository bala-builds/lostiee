import type { Attempt, Claim, Item, Match, WatchNotice } from "@/lib/models";
import { SESSION_KEY, parseSession } from "@/lib/services/session/session";
import { deviceId } from "@/lib/format";
import type { BoardStore } from "@/lib/repositories/store";

/**
 * The board as the browser sees it: every call is one request to `/api/board`.
 *
 * Rows are filtered by the server, not here. The session token travels in a
 * header so the server knows whose reports these are, and the finder's private
 * answers are stripped before the response leaves the server.
 */
const BASE = "/api/board";

function token(): string {
  if (typeof window === "undefined") return "";
  return parseSession(window.localStorage.getItem(SESSION_KEY))?.id ?? "";
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}/${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      "x-trace-session": token(),
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
  const text = await res.text();
  const body = text ? JSON.parse(text) : {};
  if (!res.ok) throw new Error(body?.reason ?? `board ${path} failed`);
  return body as T;
}

const post = <T>(path: string, body: unknown) =>
  call<T>(path, { method: "POST", body: JSON.stringify(body) });
const patch = <T>(path: string, body: unknown) =>
  call<T>(path, { method: "PATCH", body: JSON.stringify(body) });

export const httpStore: BoardStore = {
  putItem: (item: Item) => post<void>("items", item),
  deleteItem: (id: string) => call<void>(`items/${encodeURIComponent(id)}`, { method: "DELETE" }),
  getItem: (id: string) => call<Item | undefined>(`items/${encodeURIComponent(id)}`),
  listItems: () => call<Item[]>("items"),

  putMatch: (match: Match) => post<void>("matches", match),
  deleteMatch: (id: string) => call<void>(`matches/${encodeURIComponent(id)}`, { method: "DELETE" }),
  getMatch: (id: string) => call<Match | undefined>(`matches/${encodeURIComponent(id)}`),
  listMatches: () => call<Match[]>("matches"),

  putClaim: (claim: Claim) => post<void>("claims", claim),
  getClaim: (id: string) => call<Claim | undefined>(`claims/${encodeURIComponent(id)}`),
  listClaims: () => call<Claim[]>("claims"),

  putAttempt: (attempt: Attempt) => post<void>("attempts", attempt),
  listAttempts: () => call<Attempt[]>(`attempts?device=${encodeURIComponent(deviceId())}`),

  putNotice: (notice: WatchNotice) => post<void>("notices", notice),
  listNotices: () => call<WatchNotice[]>("notices"),
  markNoticeRead: (id: string) => patch<void>(`notices/${encodeURIComponent(id)}`, { read: true }),

  getMeta: (key: string) => call<string | undefined>(`meta/${encodeURIComponent(key)}`),
  setMeta: (key: string, value: string) => post<void>("meta", { key, value }),
};

/** Register this device's sign-in and keep the token the server hands back. */
export async function openSession(name: string, handle: string) {
  return post<{ id: string; name: string; handle: string; since: string }>("session", {
    name,
    handle,
  });
}

/** Answer a claim on the server, which is the only place the answers are graded. */
export async function sendClaim(body: {
  matchId: string;
  foundItemId: string;
  claimantName: string;
  deviceId: string;
  answers: string[];
}) {
  return post<Claim>("claim", body);
}
