import type { Item, PrivateFact } from "@/lib/models";

/**
 * Who is using this device.
 *
 * The campus pilot has no passwords and no hosted accounts: a person types a
 * name and a phone number once, and this device remembers them until they sign
 * out. Everything here is pure, so the rules can be read and tested without a
 * browser.
 */
export interface Session {
  name: string;
  handle: string;
  since: string;
  /** The server's token for this sign-in, once it has one. */
  id?: string;
}

/** The part of `localStorage` a session needs, so tests can pass a plain object. */
export interface SessionStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Where the session lives on the device. */
export const SESSION_KEY = "trace.session";

const MIN_NAME = 2;
const MIN_DIGITS = 6;

/** A phone typed any way becomes one handle, so two spellings cannot own one report twice. */
export function normaliseHandle(raw: string): string {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, "");
  return digits.length >= MIN_DIGITS ? `+${digits}` : trimmed.toLowerCase();
}

/** A session from two fields, or null when either is too thin to be an identity. */
export function makeSession(name: string, handle: string, now = new Date()): Session | null {
  const cleanName = name.trim().replace(/\s+/g, " ");
  const cleanHandle = normaliseHandle(handle);
  if (cleanName.length < MIN_NAME) return null;
  if (cleanHandle.replace(/\D/g, "").length < MIN_DIGITS) return null;
  return { name: cleanName, handle: cleanHandle, since: now.toISOString() };
}

/** Read a session back from stored text, refusing anything that is not one. */
export function parseSession(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<Session>;
    if (typeof data.name !== "string" || typeof data.handle !== "string") return null;
    const name = data.name.trim();
    const handle = data.handle.trim();
    if (name.length < MIN_NAME || handle.length < 2) return null;
    const since = typeof data.since === "string" ? data.since : new Date(0).toISOString();
    const id = typeof data.id === "string" && data.id ? data.id : undefined;
    return id ? { name, handle, since, id } : { name, handle, since };
  } catch {
    return null;
  }
}

/** The session this device is holding, if any. */
export function loadSession(store: SessionStore): Session | null {
  return parseSession(store.getItem(SESSION_KEY));
}

/** Remember a session on this device. */
export function saveSession(store: SessionStore, session: Session): Session {
  store.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

/** Forget it. Reports stay on the board; the person is signed out. */
export function clearSession(store: SessionStore): void {
  store.removeItem(SESSION_KEY);
}

/** The handle that filed a report: the session it was created under. */
export function ownerOf(item: Item): string {
  return normaliseHandle(item.ownerHandle ?? item.contactHandle);
}

/** Whether this report belongs to whoever is signed in. */
export function ownsItem(session: Session | null, item: Item): boolean {
  if (!session) return false;
  return ownerOf(item) === normaliseHandle(session.handle);
}

/** The finder's recorded answers: theirs to read, nobody else's. */
export function visiblePrivateFacts(session: Session | null, item: Item): PrivateFact[] {
  return ownsItem(session, item) ? item.privateFacts : [];
}

/** Two letters for the account chip. */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0].charAt(0);
  const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
  return (first + last).toUpperCase();
}
