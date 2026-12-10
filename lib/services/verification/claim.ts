import type { ClaimAnswer } from "@/lib/models";
import { answerSimilarity, ANSWER_PASS } from "@/lib/services/verification/grade";
import { PASS_MARK } from "@/lib/services/questions/bank";

/**
 * Grading a claim is pure: answers in, a verdict out. It lives here, apart from
 * the screen that collects the answers, so the rule can be read and tested in
 * one place.
 */
export interface Verdict {
  correctCount: number;
  passed: boolean;
  code: string;
  status: "verified" | "rejected";
}

/** The claim code alphabet: no 0, O, 1 or I to misread at a desk. */
export const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/** A four-character claim code, with an injectable random source for tests. */
export function makeClaimCode(random: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < 4; i += 1) out += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  return `TRC-${out}`;
}

/** Grade one answer against what the finder recorded. */
export function gradeAnswer(question: string, answer: string, truth: string): ClaimAnswer {
  const similarity = answerSimilarity(answer, truth);
  return { question, answer, correct: similarity >= ANSWER_PASS, similarity };
}

/** Grade a whole claim: two of three passes and issues a code. */
export function gradeClaim(answers: ClaimAnswer[], random: () => number = Math.random): Verdict {
  const correctCount = answers.filter((a) => a.correct).length;
  const passed = correctCount >= PASS_MARK;
  return {
    correctCount,
    passed,
    code: passed ? makeClaimCode(random) : "",
    status: passed ? "verified" : "rejected",
  };
}
