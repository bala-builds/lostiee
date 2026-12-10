import { test } from "node:test";
import assert from "node:assert/strict";
import { rankMatches, MATCH_THRESHOLD } from "@/lib/services/matching/score";
import { gradeAnswer, gradeClaim, makeClaimCode } from "@/lib/services/verification/claim";
import { scoreVariantMatch } from "@/lib/services/matching/variant";
import { makeItem } from "@/test/helpers";
import { normalise, answerSimilarity, ANSWER_PASS } from "@/lib/services/verification/grade";
import { questionsFor, VERIFIER_QUESTIONS, PASS_MARK } from "@/lib/services/questions/bank";
import { CATEGORIES } from "@/lib/models";

/** A fixed pseudo random source, so the claim code is predictable in tests. */
function seeded(values: number[]): () => number {
  let i = 0;
  return () => values[i++ % values.length];
}

test("report to match to verify to claim code, the happy path", () => {
  // 1. a lost report and a found report of the same wallet
  const lost = makeItem({ id: "l1", role: "lost", occurredAt: "2026-12-10T09:00:00.000Z" });
  const found = makeItem({ id: "f1", role: "found", occurredAt: "2026-12-10T15:00:00.000Z" });

  // 2. the match is computed, not asserted
  const ranked = rankMatches(lost, [found], []);
  const top = ranked[0];
  assert.ok(top.score.total >= MATCH_THRESHOLD, `expected a match, got ${top.score.total}`);
  assert.ok(top.score.evidence.length > 0);

  // 3. the claimant answers the finder's three questions, two of them right
  const facts = found.privateFacts;
  const answers = [
    gradeAnswer(facts[0].question, "dark brown", facts[0].answer),
    gradeAnswer(facts[1].question, "two library slips", facts[1].answer),
    gradeAnswer(facts[2].question, "no idea", facts[2].answer),
  ];

  // 4. two out of three passes and issues a code
  const verdict = gradeClaim(answers, seeded([0, 0, 0, 0]));
  assert.equal(verdict.correctCount, 2);
  assert.equal(verdict.passed, true);
  assert.equal(verdict.status, "verified");
  assert.equal(verdict.code, "TRC-2222");
});

test("one right answer out of three is rejected and issues no code", () => {
  const found = makeItem({ id: "f1", role: "found" });
  const facts = found.privateFacts;
  const answers = [
    gradeAnswer(facts[0].question, "dark brown", facts[0].answer),
    gradeAnswer(facts[1].question, "a bus ticket", facts[1].answer),
    gradeAnswer(facts[2].question, "nothing at all", facts[2].answer),
  ];
  const verdict = gradeClaim(answers);
  assert.equal(verdict.correctCount, 1);
  assert.equal(verdict.passed, false);
  assert.equal(verdict.status, "rejected");
  assert.equal(verdict.code, "");
});

test("an empty answer set cannot pass", () => {
  const verdict = gradeClaim([]);
  assert.equal(verdict.correctCount, 0);
  assert.equal(verdict.passed, false);
});

test("claim codes are four characters from an unambiguous alphabet", () => {
  for (let i = 0; i < 50; i += 1) {
    assert.match(makeClaimCode(), /^TRC-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/);
  }
});

test("the variant demo path ranks its own board and explains the number", () => {
  const item = {
    title: "Black leather wallet",
    place: "Reading room, ground floor",
    colour: "black",
    mark: "stitched edge, ID window",
    contents: "NIAT ID card and two library slips",
  };
  const other = {
    title: "Round-framed spectacles",
    place: "Second floor silent zone",
    colour: "tortoise brown",
    mark: "left arm taped",
    contents: "blue hard case",
  };
  const q = { text: "black leather wallet", place: "Reading room, ground floor", colour: "black" };
  const a = scoreVariantMatch(item, q);
  const b = scoreVariantMatch(other, q);
  assert.ok(a.score > b.score);
  assert.ok(a.score <= 97);
  assert.ok(a.reasons.some((r) => r.startsWith("Description overlaps")));
  assert.ok(a.reasons.some((r) => r.startsWith("Same place")));
  assert.ok(a.reasons.some((r) => r.startsWith("Colour matches")));
});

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
