import { test } from "node:test";
import assert from "node:assert/strict";
import { priorityScore, peopleFactor, WEIGHTS } from "@/lib/priority";

test("weights add up to one", () => {
  const sum = WEIGHTS.severity + WEIGHTS.people + WEIGHTS.waiting;
  assert.ok(Math.abs(sum - 1) < 1e-9);
});

test("a severe request with many people and a long wait scores highest", () => {
  const worst = priorityScore({ severity: 5, people: 500, hours: 8 });
  const middling = priorityScore({ severity: 3, people: 10, hours: 2 });
  const trivial = priorityScore({ severity: 1, people: 0, hours: 0 });
  assert.ok(worst.score > middling.score);
  assert.ok(middling.score > trivial.score);
  assert.ok(worst.score <= 99);
  assert.ok(trivial.score >= 0);
});

test("severity is clamped to the 1 to 5 scale", () => {
  assert.equal(priorityScore({ severity: 9, people: 0, hours: 0 }).score, priorityScore({ severity: 5, people: 0, hours: 0 }).score);
  assert.equal(priorityScore({ severity: -3, people: 0, hours: 0 }).score, priorityScore({ severity: 1, people: 0, hours: 0 }).score);
});

test("people factor grows with the crowd but never passes one", () => {
  assert.ok(peopleFactor(0) < peopleFactor(10));
  assert.ok(peopleFactor(10) < peopleFactor(1000));
  assert.ok(peopleFactor(1000000) <= 1);
  assert.equal(peopleFactor(0), peopleFactor(-5));
});

test("waiting time stops adding weight after six hours", () => {
  assert.equal(
    priorityScore({ severity: 3, people: 20, hours: 6 }).score,
    priorityScore({ severity: 3, people: 20, hours: 48 }).score
  );
});

test("every score carries the reasons that produced it", () => {
  const r = priorityScore({ severity: 4, people: 120, hours: 6 });
  assert.equal(r.reasons.length, 3);
  assert.ok(r.reasons.some((x) => x.includes("Severity 4 of 5")));
  assert.ok(r.reasons.some((x) => x.includes("120 people")));
  assert.ok(r.reasons.some((x) => x.includes("6h")));
});

test("a request with nobody affected still reports severity and waiting", () => {
  const r = priorityScore({ severity: 4, people: 0, hours: 1 });
  assert.ok(!r.reasons.some((x) => x.includes("people affected")));
  assert.equal(r.reasons.length, 2);
});
