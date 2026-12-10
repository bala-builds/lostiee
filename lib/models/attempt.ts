/** One try at a claim, kept so a refused claimant cannot retry forever. */
export interface Attempt {
  id: string;
  itemId: string;
  itemTitle?: string;
  deviceId: string;
  at: string;
  outcome: "passed" | "failed";
  /** Which of the owner questions this attempt got wrong, in the order asked. */
  wrongQuestions?: string[];
  correctCount?: number;
}
