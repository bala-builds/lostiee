import { test } from "node:test";
import assert from "node:assert/strict";
import { normalise, answerSimilarity, ANSWER_PASS } from "@/lib/verify/grade";

test("normalise lowercases, strips punctuation and folds number words", () => {
  assert.equal(normalise("Two Library Slips!"), "2 library slips");
  assert.equal(normalise("grey"), "grey");
  assert.equal(normalise("gray"), "grey");
});

test("an exact answer scores one", () => {
  assert.equal(answerSimilarity("dark brown", "dark brown"), 1);
  assert.equal(answerSimilarity("Two slips", "two slips"), 1);
});

test("a close answer passes and an unrelated one does not", () => {
  const close = answerSimilarity("brown lining inside", "dark brown lining");
  const unrelated = answerSimilarity("red plastic cover", "dark brown lining");
  assert.ok(close >= ANSWER_PASS, `close answer should pass, got ${close}`);
  assert.ok(unrelated < ANSWER_PASS, `unrelated answer should fail, got ${unrelated}`);
});

test("containment counts as a strong answer", () => {
  assert.ok(answerSimilarity("the lining is dark brown", "dark brown") >= 0.8);
});

test("empty answers never pass", () => {
  assert.equal(answerSimilarity("", "dark brown"), 0);
  assert.equal(answerSimilarity("dark brown", ""), 0);
});

test("one wrong word does not sink an otherwise right answer", () => {
  const typo = answerSimilarity("dark browm lining", "dark brown lining");
  assert.ok(typo >= ANSWER_PASS, `typo should still pass, got ${typo}`);
});
