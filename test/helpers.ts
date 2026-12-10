import type { Category, ImageSignature, Item } from "@/lib/models";

/** A fixed image fingerprint, so scoring tests do not depend on a photo. */
export function signature(colour = { r: 20, g: 20, b: 20 }, hash = "1111000011110000"): ImageSignature {
  return {
    ahash: hash,
    dhash: hash,
    palette: [
      { ...colour, w: 1 },
      { r: 40, g: 40, b: 40, w: 0.5 },
      { r: 90, g: 90, b: 90, w: 0.3 },
      { r: 140, g: 140, b: 140, w: 0.2 },
      { r: 200, g: 200, b: 200, w: 0.1 },
    ],
    aspect: 1,
    brightness: 0.4,
  };
}

type Overrides = Partial<Item> & { category?: Category };

/** A complete report with sensible defaults, overridable per test. */
export function makeItem(over: Overrides = {}): Item {
  return {
    id: over.id ?? "item-1",
    ref: over.ref ?? "LF-0001",
    role: over.role ?? "lost",
    title: over.title ?? "Black leather wallet",
    description: over.description ?? "Bifold wallet, black leather, student ID inside",
    category: over.category ?? "wallet",
    placeId: over.placeId ?? "library",
    placeLabel: over.placeLabel ?? "Central Library",
    lat: over.lat ?? 17.385,
    lng: over.lng ?? 78.4867,
    occurredAt: over.occurredAt ?? "2026-12-10T09:00:00.000Z",
    photo: over.photo ?? "data:image/jpeg;base64,AAAA",
    signature: over.signature ?? signature(),
    contactName: over.contactName ?? "Ravi",
    contactHandle: over.contactHandle ?? "+919885669054",
    ownerHandle: over.ownerHandle,
    privateFacts: over.privateFacts ?? [
      { question: "What colour is the inside lining?", answer: "dark brown" },
      { question: "What is in the front pocket right now?", answer: "two library slips" },
      { question: "Is there a scratch, mark or engraving anywhere?", answer: "scratch on the left fold" },
    ],
    attrs: over.attrs,
    status: over.status ?? "open",
    createdAt: over.createdAt ?? "2026-12-10T09:00:00.000Z",
    seeded: over.seeded,
  };
}
