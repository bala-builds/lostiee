"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import type { Item, Match } from "@/lib/types";
import { getItem, listMatches } from "@/lib/store/db";
import { shortDate } from "@/lib/format";

export default function CasePage() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<Item | null>(null);
  const [match, setMatch] = useState<Match | null>(null);

  useEffect(() => {
    (async () => {
      const it = await getItem(id);
      if (!it) return;
      setItem(it);
      const all = await listMatches();
      const m = all.find((x) => x.lostId === id || x.foundId === id);
      if (m) setMatch(m);
    })();
  }, [id]);

  if (!item) {
    return (
      <>
        <TopBar />
        <p className="small mt24">Loading case…</p>
      </>
    );
  }

  return (
    <>
      <TopBar />
      <Link href="/cases" className="back">
        ← The board
      </Link>
      <div className="mt16" style={{ marginTop: 14 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.photo}
          alt=""
          style={{ width: "100%", borderRadius: 16, border: "1px solid var(--line)", aspectRatio: "4/3", objectFit: "cover" }}
        />
      </div>
      <div className="section-head" style={{ marginTop: 16 }}>
        <span className={`badge ${item.role}`}>{item.role}</span>
        <span className="tiny mono">{item.ref}</span>
      </div>
      <h1 className="h1" style={{ fontSize: 30, marginTop: 8 }}>
        {item.title}
      </h1>
      <p style={{ color: "var(--ink-2)", marginTop: 0 }}>{item.description}</p>

      <div className="card tight mt16">
        <div className="stack" style={{ gap: 8, fontSize: 13.5 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span className="tiny">Where</span>
            <span>{item.placeLabel}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span className="tiny">When</span>
            <span>{shortDate(item.occurredAt)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span className="tiny">Reported by</span>
            <span>{item.contactName}</span>
          </div>
        </div>
      </div>

      {match ? (
        <div className="card mt16">
          <p className="label">Possible match</p>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <p className="h3" style={{ margin: 0 }}>
              {Math.round(match.score.total * 100)}% confidence
            </p>
            <Link href={`/match/${match.id}`} className="btn sm">
              Open
            </Link>
          </div>
          <p className="note">{match.score.evidence[0]}</p>
        </div>
      ) : (
        <p className="note">
          {item.role === "found"
            ? "No owner has come forward yet. When one does, they answer three questions drawn from what the finder recorded."
            : "Trace keeps checking every new find against this report."}
        </p>
      )}
    </>
  );
}
