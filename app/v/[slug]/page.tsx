import { notFound } from "next/navigation";
import type { Metadata } from "next";
import LostApp from "@/components/LostApp";
import DisasterApp from "@/components/DisasterApp";
import { LOST_VARIANTS } from "@/lib/variants/lost";
import { DISASTER_VARIANTS } from "@/lib/variants/disaster";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return [
    ...LOST_VARIANTS.map((v) => ({ slug: v.slug })),
    ...DISASTER_VARIANTS.map((v) => ({ slug: v.slug })),
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const lost = LOST_VARIANTS.find((v) => v.slug === slug);
  const dis = DISASTER_VARIANTS.find((v) => v.slug === slug);
  const title = lost?.title ?? dis?.title ?? "Trace";
  return { title: `${title} · Trace` };
}

export default async function VariantPage({ params }: Props) {
  const { slug } = await params;

  const lost = LOST_VARIANTS.find((v) => v.slug === slug);
  if (lost) return <LostApp variant={lost} />;

  const dis = DISASTER_VARIANTS.find((v) => v.slug === slug);
  if (dis) return <DisasterApp variant={dis} />;

  notFound();
}
