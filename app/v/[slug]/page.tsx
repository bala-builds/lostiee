import { notFound } from "next/navigation";
import type { Metadata } from "next";
import LostApp from "@/components/LostApp";
import DisasterApp from "@/components/DisasterApp";
import { allSlugs, findVariant, type VariantEntry } from "@/lib/variants/registry";

type Props = { params: Promise<{ slug: string }> };

/** Every demo the registry knows about, as router params. */
export function generateStaticParams() {
  return allSlugs().map((slug) => ({ slug }));
}

/** Title each demo page after the demo itself. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = findVariant(slug);
  return { title: `${entry?.variant.title ?? "Trace"} · Trace` };
}

/** Draw whichever family the registry says owns this slug. */
function VariantBody({ entry }: { entry: VariantEntry }) {
  if (entry.kind === "lost") return <LostApp variant={entry.variant} />;
  return <DisasterApp variant={entry.variant} />;
}

export default async function VariantPage({ params }: Props) {
  const { slug } = await params;
  const entry = findVariant(slug);
  if (!entry) notFound();
  return <VariantBody entry={entry} />;
}
