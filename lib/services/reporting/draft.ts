import type { Category, ImageSignature, Item, ItemAttrs, Place, Role } from "@/lib/models";

/**
 * Everything a report form collects, before it becomes an {@link Item}.
 *
 * Deliberately flat and free of React state: this is what the screen hands over,
 * so the shape can be built and checked in a test with no browser.
 */
export interface DraftInput {
  id: string;
  ref: string;
  role: Role;
  title: string;
  description: string;
  category: Category;
  place: Place;
  occurredAt: string;
  photo: string;
  /** The bucket key for the photo, when it was stored there. */
  photoKey?: string;
  signature: ImageSignature;
  name: string;
  contact: string;
  /** The session that filed it, so the board knows whose report this is. */
  ownerHandle?: string;
  questions: string[];
  answers: string[];
  attrs?: ItemAttrs | null;
  createdAt: string;
}

/**
 * The reason this report cannot be sent yet, or null when it can.
 *
 * One function, so the rule is the same whether it is checked on submit or
 * shown next to a field later.
 */
export function draftProblem(input: {
  photo: string | null;
  title: string;
  role: Role;
  questions: string[];
  answers: string[];
}): string | null {
  if (!input.photo) return "Add a photo first.";
  if (!input.title.trim()) return "Give it a one-line name.";
  const needsAnswers = input.role === "found";
  const blanks = input.answers.slice(0, input.questions.length).some((a) => !a.trim());
  if (needsAnswers && blanks) return "Answer the three owner-only questions. They stay private.";
  return null;
}

/**
 * Turn a filled-in form into the report the board stores.
 *
 * Pure: the same input always gives the same item, which is what makes the
 * report path testable without a browser or a database.
 */
export function buildItem(input: DraftInput): Item {
  const privateFacts =
    input.role === "found"
      ? input.questions.map((question, i) => ({ question, answer: input.answers[i] ?? "" }))
      : [];
  return {
    id: input.id,
    ref: input.ref,
    role: input.role,
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category,
    placeId: input.place.id,
    placeLabel: input.place.label,
    lat: input.place.lat,
    lng: input.place.lng,
    occurredAt: input.occurredAt,
    photo: input.photo,
    photoKey: input.photoKey,
    signature: input.signature,
    contactName: input.name.trim() || "Anonymous",
    contactHandle: input.contact.trim(),
    ownerHandle: input.ownerHandle?.trim() || undefined,
    privateFacts,
    attrs: input.attrs ?? undefined,
    status: "open",
    createdAt: input.createdAt,
  };
}
