/** The fused score for one pair of reports, with the reasons behind it. */
export interface MatchScore {
  total: number;
  image: number;
  text: number;
  spacetime: number;
  /** Present only when both reports were read by the vision model. */
  vision?: number;
  evidence: string[];
  blocked: boolean;
}

/** A computed pairing between one lost report and one found report. */
export interface Match {
  id: string;
  lostId: string;
  foundId: string;
  score: MatchScore;
  createdAt: string;
}
