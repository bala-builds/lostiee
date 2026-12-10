import type { ReactNode } from "react";

/**
 * The banner a section opens on: the campus photograph under a forest wash,
 * with the section's name in the display serif. Claims and Trust both use it, so
 * they read as one product rather than two pages.
 */
export default function PageBanner({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="page-banner">
      <div className="page-banner-copy">
        <p className="hero-eyebrow">{eyebrow}</p>
        <h1 className="h1">{title}</h1>
        <p className="lede">{children}</p>
      </div>
    </section>
  );
}
