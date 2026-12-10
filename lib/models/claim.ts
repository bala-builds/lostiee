/** One graded answer in a claim. */
export interface ClaimAnswer {
  question: string;
  answer: string;
  correct: boolean;
  similarity: number;
}

/** The outcome of a claim, including the code issued when it passes. */
export interface Claim {
  id: string;
  matchId: string;
  foundItemId: string;
  claimantName: string;
  answers: ClaimAnswer[];
  correctCount: number;
  passed: boolean;
  code: string;
  slot: string;
  status: "verified" | "rejected" | "handed_over";
  createdAt: string;
  deviceId: string;
}
