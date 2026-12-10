import { test } from "node:test";
import assert from "node:assert/strict";
import { questionsFor, VERIFIER_QUESTIONS, PASS_MARK } from "@/lib/verify/questions";
import { CATEGORIES } from "@/lib/types";

test("every category has exactly three owner questions", () => {
  for (const { id } of CATEGORIES) {
    const qs = questionsFor(id);
    assert.equal(qs.length, VERIFIER_QUESTIONS, `${id} should ask ${VERIFIER_QUESTIONS} questions`);
    assert.equal(new Set(qs).size, qs.length, `${id} should not repeat a question`);
    for (const q of qs) assert.ok(q.trim().endsWith("?"), `${id}: "${q}" should be a question`);
  }
});

test("two of three is the pass mark and it is below the number asked", () => {
  assert.equal(PASS_MARK, 2);
  assert.ok(PASS_MARK < VERIFIER_QUESTIONS);
});

test("questions never hint at the answer the finder recorded", () => {
  const forbidden = ["black", "brown", "two", "scratch on", "library slips"];
  for (const { id } of CATEGORIES) {
    for (const q of questionsFor(id)) {
      const lower = q.toLowerCase();
      for (const word of forbidden) {
        assert.ok(!lower.includes(word), `${id}: "${q}" leaks "${word}"`);
      }
    }
  }
});

test("an unknown category falls back to the general questions", () => {
  // @ts-expect-error deliberately passing a category outside the union
  const qs = questionsFor("spaceship");
  assert.equal(qs.length, VERIFIER_QUESTIONS);
  assert.ok(qs[0].includes("mark"));
});
