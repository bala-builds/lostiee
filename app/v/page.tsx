import Link from "next/link";
import { LOST_VARIANTS } from "@/lib/variants/lost";
import { DISASTER_VARIANTS } from "@/lib/variants/disaster";

export const metadata = { title: "Fifty working demos · Trace" };

export default function Hub() {
  return (
    <main className="vhub">
      <h1>Fifty working demos</h1>
      <p className="vblurb">Each one runs on its own, with its own data and its own vocabulary.</p>

      <h2>Lost and found, twenty five settings</h2>
      <ul>
        {LOST_VARIANTS.map((v) => (
          <li key={v.slug}>
            <Link href={`/v/${v.slug}`}>
              {v.title}
              <span>{v.blurb}</span>
            </Link>
          </li>
        ))}
      </ul>

      <h2>Disaster response, twenty five scenarios</h2>
      <ul>
        {DISASTER_VARIANTS.map((v) => (
          <li key={v.slug}>
            <Link href={`/v/${v.slug}`}>
              {v.title}
              <span>{v.blurb}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
