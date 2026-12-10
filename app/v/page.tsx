import Link from "next/link";
import { variantFamilies } from "@/lib/variants/registry";

/** Title for the demo index. */
export const metadata = { title: "Fifty working demos · Trace" };

/** The index of every demo, built from the registry rather than two hand-written lists. */
export default function Hub() {
  return (
    <main className="vhub in-shell">
      <h1>Fifty working demos</h1>
      <p className="vblurb">Each one runs on its own, with its own data and its own vocabulary.</p>
      {variantFamilies().map((family) => (
        <section key={family.kind}>
          <h2>{family.heading}</h2>
          <ul>
            {family.items.map((item) => (
              <li key={item.slug}>
                <Link href={`/v/${item.slug}`}>
                  {item.title}
                  <span>{item.blurb}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
