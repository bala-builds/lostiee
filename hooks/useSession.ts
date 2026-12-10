"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  SESSION_KEY,
  clearSession,
  makeSession,
  parseSession,
  saveSession,
  type Session,
} from "@/lib/services/session/session";
import { openSession } from "@/lib/repositories/http-store";

/** Fired on this tab whenever the session changes, so every header updates at once. */
const SESSION_EVENT = "trace.session.changed";

function subscribe(onChange: () => void) {
  window.addEventListener(SESSION_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(SESSION_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The stored text, read straight from the device: the session is external state. */
function readRaw(): string | null {
  return window.localStorage.getItem(SESSION_KEY);
}

function announce() {
  window.dispatchEvent(new Event(SESSION_EVENT));
}

/** Nothing to subscribe to: this only answers whether the client has taken over yet. */
const noSubscribe = () => () => {};

/**
 * The session on this device, and the two moves that change it.
 *
 * `ready` is false until the client has taken over from the server, because the
 * server cannot know who is holding this browser. Nothing that depends on the
 * session renders before that, so a reload never flashes the wrong screen.
 */
export function useSession() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const ready = useSyncExternalStore(noSubscribe, () => true, () => false);
  const session = useMemo<Session | null>(() => parseSession(raw), [raw]);

  const signIn = useCallback((name: string, handle: string) => {
    const next = makeSession(name, handle);
    if (!next) return null;
    saveSession(window.localStorage, next);
    announce();
    // The board lives on the server, so the sign-in is registered there too. The
    // token it returns is what makes the reports filed here this person's own.
    openSession(next.name, next.handle)
      .then((row) => {
        const held = parseSession(window.localStorage.getItem(SESSION_KEY));
        if (held && held.handle === next.handle) {
          saveSession(window.localStorage, { ...held, id: row.id });
          announce();
        }
      })
      .catch(() => {
        // Offline or the server refused: the device still holds the session, and
        // reports filed now carry the handle it was typed with.
      });
    return next;
  }, []);

  const signOut = useCallback(() => {
    clearSession(window.localStorage);
    announce();
  }, []);

  return { session, ready, signIn, signOut };
}
