import type { ClaimAnswer } from "@/lib/types";
import { answerSimilarity, ANSWER_PASS } from "./grade";
import { PASS_MARK } from "./questions";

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

export const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export function makeClaimCode(random: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < 4; i += 1) out += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  return `TRC-${out}`;
}

export function gradeAnswer(question: string, answer: string, truth: string): ClaimAnswer {
  const similarity = answerSimilarity(answer, truth);
  return { question, answer, correct: similarity >= ANSWER_PASS, similarity };
}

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
