/** What each of the three agents is allowed to see, and what it reports back. */

/** The owner's side of a case, as the Lost Agent reads it. */
export interface LostView {
  title: string;
  description: string;
  place: string;
  when: string;
}

/** The finder's side, including how many private answers are held back. */
export interface FoundView {
  title: string;
  description: string;
  place: string;
  when: string;
  privateCount: number;
}

/** The fused score the agents are briefed with. */
export interface ScoreView {
  total: number;
  evidence: string[];
}

/** Everything the agents get: both reports and the computed score. */
export interface AgentInput {
  lost: LostView;
  found: FoundView;
  score: ScoreView;
}

/** One line of what an agent concluded. */
export interface AgentTrace {
  lost: { reading: string; asks: string[] };
  found: { reading: string; held: string[] };
  verifier: { checks: string[]; decision: string };
}
