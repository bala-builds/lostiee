import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SESSION_KEY,
  clearSession,
  initials,
  loadSession,
  makeSession,
  normaliseHandle,
  ownsItem,
  parseSession,
  saveSession,
  visiblePrivateFacts,
} from "@/lib/services/session/session";
import { makeItem } from "./helpers";

/** Stand-in for localStorage, so the session rules run with no browser. */
function memoryStore() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    size: () => data.size,
  };
}

const KIRAN = { name: "Kiran Kumar", handle: "+91 90000 66778" };
const RAVI = { name: "Ravi Teja", handle: "+91 90000 11111" };

test("a name and a phone make a session, and the phone is folded to one handle", () => {
  const session = makeSession("  Kiran   Kumar ", "+91 90000 66778");
  assert.ok(session);
  assert.equal(session.name, "Kiran Kumar", "spacing inside a name is collapsed");
  assert.equal(session.handle, "+919000066778", "spacing inside a phone number is dropped");
  assert.equal(normaliseHandle("+91 90000 66778"), normaliseHandle("+919000066778"), "one phone, one handle");
});

test("a session is refused when there is not enough of a name or a number", () => {
  assert.equal(makeSession("", "+91 90000 66778"), null);
  assert.equal(makeSession("K", "+91 90000 66778"), null);
  assert.equal(makeSession("Kiran", "12345"), null);
  assert.equal(makeSession("Kiran", ""), null);
});

test("signing in survives a reload, until the device is signed out", () => {
  const store = memoryStore();
  const session = makeSession(KIRAN.name, KIRAN.handle);
  assert.ok(session);

  saveSession(store, session);
  assert.deepEqual(loadSession(store), session, "a reload reads the same person back");

  clearSession(store);
  assert.equal(loadSession(store), null, "signing out leaves no session behind");
  assert.equal(store.size(), 0, "and nothing at all under the session key");
  assert.equal(store.getItem(SESSION_KEY), null);
});

test("stored text that is not a session is ignored rather than trusted", () => {
  assert.equal(parseSession(null), null);
  assert.equal(parseSession("not json"), null);
  assert.equal(parseSession("{}"), null);
  assert.equal(parseSession(JSON.stringify({ name: "Kiran" })), null, "a handle is required");
  assert.equal(parseSession(JSON.stringify({ name: "", handle: "+919000066778" })), null);
});

test("a report belongs to the handle that filed it", () => {
  const mine = makeSession(KIRAN.name, KIRAN.handle);
  const other = makeSession(RAVI.name, RAVI.handle);
  const item = makeItem({ ownerHandle: "+919000066778" });

  assert.equal(ownsItem(mine, item), true);
  assert.equal(ownsItem(other, item), false);
  assert.equal(ownsItem(null, item), false, "nobody signed in owns nothing");
});

test("a report filed before sessions falls back to the contact on it", () => {
  const item = makeItem({ contactHandle: "+919000066778" });
  const mine = makeSession(KIRAN.name, KIRAN.handle);
  assert.equal(ownsItem(mine, item), true);
  assert.equal(ownsItem(makeSession(RAVI.name, RAVI.handle), item), false);
});

test("a second person cannot see the first person's private details", () => {
  const mine = makeSession(KIRAN.name, KIRAN.handle);
  const other = makeSession(RAVI.name, RAVI.handle);
  const item = makeItem({
    role: "found",
    ownerHandle: "+919000066778",
    privateFacts: [
      { question: "What colour is the lining?", answer: "dark brown" },
      { question: "What is in the front pocket?", answer: "two library slips" },
    ],
  });

  assert.equal(visiblePrivateFacts(mine, item).length, 2, "the finder reads their own answers");
  assert.deepEqual(visiblePrivateFacts(other, item), [], "nobody else reads them");
  assert.deepEqual(visiblePrivateFacts(null, item), [], "nor does a signed-out browser");
});

test("the account chip has two letters to show", () => {
  assert.equal(initials("Kiran Kumar"), "KK");
  assert.equal(initials("Balu"), "B");
  assert.equal(initials("  "), "?");
});
