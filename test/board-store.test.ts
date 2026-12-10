import assert from "node:assert/strict";
import test from "node:test";
import type { Item } from "@/lib/models";
import { MemoryStore } from "@/lib/repositories/memory-store";
import { memoryStore } from "@/lib/repositories/memory-store";
import { answerClaim, redact, writeBoard } from "@/lib/services/board/board";

const item = (over: Partial<Item> = {}): Item => ({
  id: "it_1",
  ref: "LF-0001",
  role: "found",
  title: "Black leather wallet",
  description: "Bifold wallet left at the library desk",
  category: "wallet",
  placeId: "library",
  placeLabel: "Central Library",
  lat: 12.9,
  lng: 77.5,
  occurredAt: new Date("2026-12-10T09:00:00Z").toISOString(),
  photo: "/samples/wallet.jpg",
  signature: { ahash: "0", dhash: "0", palette: [], aspect: 1, brightness: 0.5 },
  contactName: "Kiran Kumar",
  contactHandle: "+91 90000 66778",
  ownerHandle: "+919000066778",
  privateFacts: [
    { question: "What colour is the inside lining?", answer: "dark blue with thin white stripes" },
    { question: "What is in the front card slot?", answer: "a metro card" },
    { question: "Which pocket holds the coins?", answer: "the left zip pocket" },
  ],
  status: "open",
  createdAt: new Date("2026-12-10T09:00:00Z").toISOString(),
  ...over,
});

test("the board store keeps a report and its private facts", async () => {
  const store = new MemoryStore();
  await store.putItem(item());
  const back = await store.getItem("it_1");
  assert.equal(back?.title, "Black leather wallet");
  assert.equal(back?.privateFacts.length, 3);
  assert.equal((await store.listItems()).length, 1);
});

test("a stranger sees the questions but never the answers", () => {
  const seen = redact(item(), "+919812345678");
  assert.equal(seen.privateFacts.length, 3);
  assert.equal(seen.privateFacts[0].question, "What colour is the inside lining?");
  assert.equal(seen.privateFacts[0].answer, "");
  assert.ok(seen.privateFacts.every((f) => f.answer === ""));
});

test("the owner still sees their own recorded answers", () => {
  const own = redact(item(), "+919000066778");
  assert.equal(own.privateFacts[0].answer, "dark blue with thin white stripes");
});

test("a visitor with no session sees a report without its answers", () => {
  const seen = redact(item(), null);
  assert.ok(seen.privateFacts.every((f) => f.answer === ""));
});

test("the server grades a claim and issues a code when the answers match", async () => {
  memoryStore.reset();
  await memoryStore.putItem(item());
  const claim = await answerClaim({
    matchId: "m_1",
    foundItemId: "it_1",
    deviceId: "dev-1",
    claimantName: "Balu",
    answers: ["dark blue with thin white stripes", "a metro card", "the left zip pocket"],
  });
  assert.equal(claim.passed, true);
  assert.equal(claim.correctCount, 3);
  assert.match(claim.code, /^TRC-[2-9A-Z]{4}$/);
  assert.equal(claim.answers[0].correct, true);
  assert.equal((await memoryStore.getItem("it_1"))?.status, "claimed");
});

test("a claim that misses is logged against the device and issues no code", async () => {
  memoryStore.reset();
  await memoryStore.putItem(item());
  const claim = await answerClaim({
    matchId: "m_1",
    foundItemId: "it_1",
    deviceId: "dev-2",
    claimantName: "Someone else",
    answers: ["red", "nothing", "no idea"],
  });
  assert.equal(claim.passed, false);
  assert.equal(claim.code, "");
  const attempts = await memoryStore.listAttempts();
  assert.equal(attempts.length, 1);
  assert.equal(attempts[0].outcome, "failed");
  assert.equal(attempts[0].deviceId, "dev-2");
  assert.equal((await memoryStore.getItem("it_1"))?.status, "open");
});

test("a stranger status change cannot wipe the finder answers", async () => {
  memoryStore.reset();
  await memoryStore.putItem(item());
  const seen = redact(item(), "+919812345678");
  const req = new Request("http://board.test/api/board/items", { method: "POST" });
  await writeBoard(req, ["items"], { ...seen, status: "matched" } as unknown as Record<string, unknown>);
  const back = await memoryStore.getItem("it_1");
  assert.equal(back?.status, "matched");
  assert.equal(back?.privateFacts[0].answer, "dark blue with thin white stripes");
});
