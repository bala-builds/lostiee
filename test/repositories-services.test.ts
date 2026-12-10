import { test } from "node:test";
import assert from "node:assert/strict";
import type { Item, Match, WatchNotice } from "@/lib/models";
import { statSync } from "node:fs";
import { submitReport, type ReportDeps, type ReportStore } from "@/lib/services/reporting/submit-report";
import { buildItem, draftProblem } from "@/lib/services/reporting/draft";
import { SAMPLE_CASES } from "@/lib/repositories/seed";
import { MATCH_THRESHOLD } from "@/lib/services/matching/score";
import { makeItem, signature } from "@/test/helpers";

/**
 * The report path, tested against an in-memory store: the service depends on
 * the interface, not on the browser database, so the rules run here in a second.
 */

function memoryStore(
  seed: Item[] = []
): ReportStore & { items: Item[]; matches: Match[]; notices: WatchNotice[] } {
  const items = [...seed];
  const matches: Match[] = [];
  const notices: WatchNotice[] = [];
  return {
    items,
    matches,
    notices,
    async listItems() {
      return [...items];
    },
    async putItem(item: Item) {
      const at = items.findIndex((i) => i.id === item.id);
      if (at >= 0) items[at] = item;
      else items.push(item);
    },
    async putMatch(match: Match) {
      matches.push(match);
    },
    async putNotice(notice: WatchNotice) {
      notices.push(notice);
    },
  };
}

function deps(store: ReportStore, total: number): ReportDeps {
  let n = 0;
  return {
    store,
    score: () => ({ total, image: total, text: total, spacetime: total, evidence: ["stub"], blocked: false }),
    newId: (prefix) => `${prefix}${++n}`,
    now: () => "2026-12-10T10:00:00.000Z",
  };
}

test("a report above the threshold becomes a match and marks both sides", async () => {
  const found = makeItem({ id: "f1", role: "found" });
  const store = memoryStore([found]);
  const lost = makeItem({ id: "l1", role: "lost" });

  const outcome = await submitReport(lost, deps(store, 0.9));

  assert.equal(outcome.matched, true);
  assert.equal(outcome.matchId, "m_1");
  assert.equal(store.matches.length, 1);
  assert.equal(store.matches[0].lostId, "l1");
  assert.equal(store.matches[0].foundId, "f1");
  assert.equal(store.items.filter((i) => i.status === "matched").length, 2);
});

test("a report below the threshold stays open and raises nothing", async () => {
  const found = makeItem({ id: "f1", role: "found" });
  const store = memoryStore([found]);
  const lost = makeItem({ id: "l1", role: "lost" });

  const outcome = await submitReport(lost, deps(store, MATCH_THRESHOLD - 0.1));

  assert.equal(outcome.matched, false);
  assert.equal(store.matches.length, 0);
  assert.equal(store.notices.length, 0);
  assert.equal(store.items.find((i) => i.id === "l1")?.status, "open");
});

test("a find wakes every open report it matches, not only the best one", async () => {
  const store = memoryStore([
    makeItem({ id: "l1", role: "lost" }),
    makeItem({ id: "l2", role: "lost" }),
    makeItem({ id: "l3", role: "lost" }),
  ]);
  const found = makeItem({ id: "f9", role: "found" });

  const outcome = await submitReport(found, deps(store, 0.95));

  assert.equal(outcome.matched, true);
  assert.equal(outcome.otherMatches, 2);
  assert.equal(store.notices.length, 3, "one notice for the best pair and one for each further match");
  assert.equal(store.matches.length, 3);
  assert.ok(store.notices.every((n) => n.foundId === "f9" && n.read === false));
});

test("the form refuses an incomplete report before any work happens", () => {
  assert.equal(
    draftProblem({ photo: null, title: "x", role: "lost", questions: [], answers: [] }),
    "Add a photo first."
  );
  assert.equal(
    draftProblem({
      photo: "data:image/png;base64,AA",
      title: "  ",
      role: "lost",
      questions: [],
      answers: [],
    }),
    "Give it a one-line name."
  );
  assert.match(
    String(
      draftProblem({
        photo: "data:image/png;base64,AA",
        title: "Wallet",
        role: "found",
        questions: ["a", "b", "c"],
        answers: ["", "x", "y"],
      })
    ),
    /owner-only questions/
  );
  assert.equal(
    draftProblem({
      photo: "data:image/png;base64,AA",
      title: "Wallet",
      role: "lost",
      questions: [],
      answers: [],
    }),
    null
  );
});

test("a draft becomes an item with trimmed text and no private facts on the lost side", () => {
  const item = buildItem({
    id: "it_1",
    ref: "LF-0101",
    role: "lost",
    title: "  Black wallet ",
    description: "  leather, stitched ",
    category: "wallet",
    place: { id: "library", label: "Library", lat: 17.1, lng: 78.1 },
    occurredAt: "2026-12-10T09:00:00.000Z",
    photo: "data:image/png;base64,AA",
    signature: signature(),
    name: "   ",
    contact: " 90000 11111 ",
    questions: ["q1", "q2", "q3"],
    answers: ["a1", "a2", "a3"],
    createdAt: "2026-12-10T10:00:00.000Z",
  });

  assert.equal(item.title, "Black wallet");
  assert.equal(item.description, "leather, stitched");
  assert.equal(item.contactName, "Anonymous");
  assert.equal(item.contactHandle, "90000 11111");
  assert.deepEqual(item.privateFacts, [], "a lost report never carries owner answers");
});

test("the seed board is complete and every sample photo is on disk", () => {
  assert.ok(SAMPLE_CASES.length >= 3);
  assert.equal(new Set(SAMPLE_CASES.map((c) => c.key)).size, SAMPLE_CASES.length);
  for (const sample of SAMPLE_CASES) {
    assert.equal(sample.facts.length, 3, `${sample.key} needs three owner questions`);
    assert.ok(sample.photo.startsWith("/samples/"));
    assert.ok(statSyncOk(`public${sample.photo}`), `${sample.photo} is missing`);
  }
});

function statSyncOk(path: string): boolean {
  try {
    return statSync(path).size > 0;
  } catch {
    return false;
  }
}
