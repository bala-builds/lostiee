import { LOST_VARIANTS, type LostVariant } from "@/lib/variants/lost";
import { DISASTER_VARIANTS, type DisasterVariant } from "@/lib/variants/disaster";

/**
 * The demo variants, as data with one lookup.
 *
 * Before this file, every screen that wanted a variant searched two arrays by
 * hand. Adding a family of demos now means adding one entry here; the pages and
 * the index read the registry and never name a family themselves.
 */

/** Which family a demo belongs to. */
export type VariantKind = "lost" | "disaster";

/** One demo, tagged with its family so callers can narrow without guessing. */
export type VariantEntry =
  { kind: "lost"; variant: LostVariant } | { kind: "disaster"; variant: DisasterVariant };

/** A demo as the index page lists it. */
export interface VariantSummary {
  slug: string;
  title: string;
  blurb: string;
}

/** A family of demos, with the heading the index page shows for it. */
export interface VariantFamily {
  kind: VariantKind;
  heading: string;
  items: VariantSummary[];
}

/** Every demo, lost family first. */
export function allVariants(): VariantEntry[] {
  return [
    ...LOST_VARIANTS.map((variant): VariantEntry => ({ kind: "lost", variant })),
    ...DISASTER_VARIANTS.map((variant): VariantEntry => ({ kind: "disaster", variant })),
  ];
}

/** The slugs the router has to be able to render. */
export function allSlugs(): string[] {
  return allVariants().map((entry) => entry.variant.slug);
}

/** One demo by slug, or null when no family owns that slug. */
export function findVariant(slug: string): VariantEntry | null {
  const lost = LOST_VARIANTS.find((v) => v.slug === slug);
  if (lost) return { kind: "lost", variant: lost };
  const disaster = DISASTER_VARIANTS.find((v) => v.slug === slug);
  if (disaster) return { kind: "disaster", variant: disaster };
  return null;
}

/** One family's demos, as the index page lists them. */
export function variantsOf(kind: VariantKind): VariantSummary[] {
  const list = kind === "lost" ? LOST_VARIANTS : DISASTER_VARIANTS;
  return list.map((v) => ({ slug: v.slug, title: v.title, blurb: v.blurb }));
}

/** The families, in the order the index page shows them. */
export function variantFamilies(): VariantFamily[] {
  return [
    { kind: "lost", heading: "Lost and found, twenty five settings", items: variantsOf("lost") },
    { kind: "disaster", heading: "Disaster response, twenty five scenarios", items: variantsOf("disaster") },
  ];
}
