import type { Category } from "@/lib/models/category";

/** Which door a report came through. */
export type Role = "lost" | "found";

/** One row of an image's colour palette, weighted by how much of the image it covers. */
export interface Palette {
  r: number;
  g: number;
  b: number;
  w: number;
}

/** The model-free fingerprint of a photo, used by the image signal. */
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

/** A question only the finder can answer, with the answer they recorded. */
export interface PrivateFact {
  question: string;
  answer: string;
}

/** One report on the board: what was lost, or what was found. */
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
  /** Where the photo lives in the bucket, when it was stored there. */
  photoKey?: string;
  signature: ImageSignature;
  contactName: string;
  contactHandle: string;
  /** The signed-in handle that filed this report, when it came from a session. */
  ownerHandle?: string;
  privateFacts: PrivateFact[];
  attrs?: ItemAttrs;
  status: "open" | "matched" | "claimed" | "returned";
  createdAt: string;
  seeded?: boolean;
}
