"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import CaseRow from "@/components/CaseRow";
import type { Item } from "@/lib/types";
import { listItems, listMatches } from "@/lib/store/db";
import { seedIfEmpty } from "@/lib/store/seed";

export default function Home() {
  const [items, setItems] = useState<Item[] | null>(null);
  const [matched, setMatched] = useState(0);

  useEffect(() => {
    (async () => {
      await seedIfEmpty();
      const [all, matches] = await Promise.all([listItems(), listMatches()]);
      setItems(all);
      setMatched(matches.filter((m) => m.score.total >= 0.62).length);
    })();
  }, []);

  const open = items?.filter((i) => i.status !== "returned") ?? [];
  const lost = open.filter((i) => i.role === "lost").length;
  const found = open.filter((i) => i.role === "found").length;

  return (
    <>
      <TopBar />

      <h1 className="h1">
        Lost something?
        <br />
        Or found it?
      </h1>
      <p className="lede">
        One place for the whole campus. Report it once, and Trace keeps looking until it is back
        with the person who can prove it is theirs.
      </p>

      <div className="doors">
        <Link href="/report/lost" className="door">
          <span className="door-icon">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#14120f" strokeWidth="1.5">
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l4.5 4.5" />
            </svg>
          </span>
          <span className="door-body">
            <span className="door-title">I lost something</span>
            <span className="door-sub">Report it and let the matches come to you</span>
          </span>
          <span className="arrow">→</span>
        </Link>

        <Link href="/report/found" className="door primary">
          <span className="door-icon">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#f7f4ec" strokeWidth="1.5">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          <span className="door-body">
            <span className="door-title">I found something</span>
            <span className="door-sub">Log it and set the questions only the owner can answer</span>
          </span>
          <span className="arrow">→</span>
        </Link>
      </div>

      <div className="stat">
        <div>
          <b>{lost}</b>
          <span>lost</span>
        </div>
        <div>
          <b>{found}</b>
          <span>found</span>
        </div>
        <div>
          <b>{matched}</b>
          <span>matched</span>
        </div>
      </div>

      <hr className="divider" />

      <div className="section-head">
        <p className="label">Open cases</p>
        <Link href="/cases">See all</Link>
      </div>

      <div className="cases">
        {items === null && <p className="small">Loading the board…</p>}
        {open.slice(0, 5).map((item) => (
          <CaseRow key={item.id} item={item} />
        ))}
      </div>

      <hr className="divider" />

      <div className="section-head">
        <p className="label">How a claim works</p>
      </div>
      <div className="card tight">
        <ol style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 9, fontSize: 13.5 }}>
          <li>Both sides post a photo, one line and where it happened.</li>
          <li>Trace fuses the photo, the words and the place and time into one score.</li>
          <li>
            Nothing is handed over until the claimant answers three questions drawn from details
            only the owner would know.
          </li>
        </ol>
        <p className="note">
          The finder never sees the answers, and the claimant never sees which answers were right.
        </p>
      </div>
    </>
  );
}
