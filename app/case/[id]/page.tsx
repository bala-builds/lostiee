"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import type { Attempt, Item, Match } from "@/lib/models";
import { getItem, listAttempts, listMatches } from "@/lib/repositories/board-repository";
import { shortDate, timeAgo } from "@/lib/format";

export default function CasePage() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<Item | null>(null);
  const [match, setMatch] = useState<Match | null>(null);
  const [tries, setTries] = useState<Attempt[]>([]);

  useEffect(() => {
    (async () => {
      const it = await getItem(id);
      if (!it) return;
      setItem(it);
      const all = await listMatches();
      const m = all.find((x) => x.lostId === id || x.foundId === id);
      if (m) setMatch(m);
      setTries((await listAttempts()).filter((a) => a.itemId === id));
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

  const refused = tries.filter((t) => t.outcome === "failed");

  return (
    <>
      <TopBar />
      <Link href="/cases" className="back">
        ← The board
      </Link>

      <figure className="case-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.photo} alt={`Photo attached to this report: ${item.title}`} />
      </figure>

      <div className="section-head" style={{ marginTop: 18 }}>
        <span className={`badge ${item.role}`}>{item.role}</span>
        <span className="tiny mono">{item.ref}</span>
      </div>
      <h1 className="h1 page-title">{item.title}</h1>
      <p className="body-text">{item.description}</p>

      <div className="card tight">
        <dl className="facts">
          <div>
            <dt>Where</dt>
            <dd>{item.placeLabel}</dd>
          </div>
          <div>
            <dt>When</dt>
            <dd>{shortDate(item.occurredAt)}</dd>
          </div>
          <div>
            <dt>Reported by</dt>
            <dd>{item.contactName}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>
              {item.status === "returned"
                ? "Returned"
                : item.status === "matched"
                  ? "Matched, waiting on ownership"
                  : item.status === "claimed"
                    ? "Claim verified"
                    : "Open"}
            </dd>
          </div>
        </dl>
      </div>

      {match ? (
        <div className="card mt16">
          <div className="row-between">
            <p className="label" style={{ margin: 0 }}>
              Possible match
            </p>
            <span className="badge match">{Math.round(match.score.total * 100)}%</span>
          </div>
          <p className="h3" style={{ margin: "8px 0 4px" }}>
            {match.score.evidence[0]}
          </p>
          <p className="note" style={{ marginTop: 0 }}>
            {match.score.evidence.slice(1, 3).join(" · ")}
          </p>
          <Link href={`/match/${match.id}`} className="btn mt16">
            Open the match
          </Link>
        </div>
      ) : (
        <p className="note">
          {item.role === "found"
            ? "No owner has come forward yet. When one does, they answer three questions drawn from what the finder recorded."
            : "This report stays on the watchlist. Trace checks every new find against it."}
        </p>
      )}

      {item.role === "found" && (
        <div className="card mt16">
          <div className="row-between">
            <p className="label" style={{ margin: 0 }}>
              Claim log
            </p>
            <span className="tiny">
              {tries.length ? `${tries.length} attempt${tries.length > 1 ? "s" : ""}` : "No attempts"}
            </span>
          </div>
          {tries.length === 0 && (
            <p className="small" style={{ margin: "8px 0 0" }}>
              Nobody has tried to claim this yet. Every attempt is recorded here, passed or refused.
            </p>
          )}
          <ul className="log-list">
            {tries.map((t) => (
              <li key={t.id} data-outcome={t.outcome}>
                <div className="log-top">
                  <span className={`log-tag ${t.outcome}`}>
                    {t.outcome === "failed" ? "Refused" : "Passed"}
                  </span>
                  <span className="tiny">{timeAgo(t.at)}</span>
                </div>
                <p className="small" style={{ margin: "4px 0 0" }}>
                  {t.correctCount ?? 0} of 3 owner questions matched.
                </p>
                {t.wrongQuestions && t.wrongQuestions.length > 0 && (
                  <ul className="wrong-list">
                    {t.wrongQuestions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          {refused.length > 0 && (
            <p className="note" style={{ borderColor: "var(--warn)" }}>
              This item is closed to any device that has failed twice. The desk takes over with proof of
              ownership.
            </p>
          )}
        </div>
      )}
    </>
  );
}
