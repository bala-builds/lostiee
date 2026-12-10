export type Role = "lost" | "found";

export type Category =
  | "wallet"
  | "phone"
  | "id-card"
  | "bag"
  | "bottle"
  | "earbuds"
  | "keys"
  | "book"
  | "charger"
  | "calculator"
  | "spectacles"
  | "other";

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "wallet", label: "Wallet" },
  { id: "phone", label: "Phone" },
  { id: "id-card", label: "ID card" },
  { id: "bag", label: "Bag" },
  { id: "bottle", label: "Bottle" },
  { id: "earbuds", label: "Earbuds" },
  { id: "keys", label: "Keys" },
  { id: "book", label: "Book" },
  { id: "charger", label: "Charger" },
  { id: "calculator", label: "Calculator" },
  { id: "spectacles", label: "Spectacles" },
  { id: "other", label: "Something else" },
];

export interface Place {
  id: string;
  label: string;
  lat: number;
  lng: number;
}

export interface Palette {
  r: number;
  g: number;
  b: number;
  w: number;
}

export interface ImageSignature {
  ahash: string;
  dhash: string;
  palette: Palette[];
  aspect: number;
  brightness: number;
}

/** What the vision model read off the photo, when a key is configured. */
export interface ItemAttrs {
  category: string;
  colour: string;
  brand: string;
  marks: string[];
  source: "model" | "manual";
}

export interface PrivateFact {
  question: string;
  answer: string;
}

export interface Item {
  id: string;
  ref: string;
  role: Role;
  title: string;
  description: string;
  category: Category;
  placeId: string;
  placeLabel: string;
  lat: number;
  lng: number;
  occurredAt: string;
  photo: string;
  signature: ImageSignature;
  contactName: string;
  contactHandle: string;
  privateFacts: PrivateFact[];
  attrs?: ItemAttrs;
  status: "open" | "matched" | "claimed" | "returned";
  createdAt: string;
  seeded?: boolean;
}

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

export interface Match {
  id: string;
  lostId: string;
  foundId: string;
  score: MatchScore;
  createdAt: string;
}

export interface ClaimAnswer {
  question: string;
  answer: string;
  correct: boolean;
  similarity: number;
}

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

/** A lost report on the watchlist that a later find matched. */
export interface WatchNotice {
  id: string;
  lostId: string;
  foundId: string;
  matchId: string;
  lostTitle: string;
  foundTitle: string;
  at: string;
  read: boolean;
}
