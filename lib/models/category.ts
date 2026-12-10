/**
 * The categories a campus lost and found desk deals in.
 *
 * A closed union, not a string, so a category can never be misspelled into
 * existence, and a single list so the chip row and the vision prompt cannot
 * drift apart.
 */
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

/** Category ids with the label shown on the chips, in the order shown. */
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

/** Every known category id, for prompts and validation. */
export const CATEGORY_IDS: readonly Category[] = CATEGORIES.map((c) => c.id);

/** Narrow an unknown value to a Category. */
export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORY_IDS as readonly string[]).includes(value);
}

/** Fall back to "other" rather than throwing when a model answers off-list. */
export function asCategory(value: unknown): Category {
  return isCategory(value) ? value : "other";
}
