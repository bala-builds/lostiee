"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ScoreRing from "@/components/ScoreRing";
import Steps from "@/components/Steps";
import AgentTrace from "@/components/AgentTrace";
import type { Item, Match } from "@/lib/models";
import { getItem, getMatch } from "@/lib/repositories/board-repository";
import { photoSrc } from "@/lib/services/photos/src";

export default function MatchPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [match, setMatch] = useState<Match | null>(null);
  const [lost, setLost] = useState<Item | null>(null);
  const [found, setFound] = useState<Item | null>(null);

  useEffect(() => {
    (async () => {
      const m = await getMatch(id);
      if (!m) return;
      setMatch(m);
      setLost((await getItem(m.lostId)) ?? null);
      setFound((await getItem(m.foundId)) ?? null);
    })();
  }, [id]);

  if (!match || !lost || !found) {
    return <p className="small mt24">Loading match…</p>;
  }

  return (
    <>
      <Link href="/cases" className="back">
        ← The board
      </Link>

      <Steps current={1} />
      <p className="eyebrow">Possible match</p>
      <h1 className="h1 page-title">This looks like yours.</h1>
      <p className="lede">
        One number, built from the photo, the words, and how close the two reports are in place and time.
      </p>

      <div className="split">
        <div className="card">
          <div className="score-hero">
            <ScoreRing value={match.score.total} size={104} />
            <div className="score-copy">
              <p className="label" style={{ marginBottom: 6 }}>
                Match confidence
              </p>
              <p className="h3" style={{ marginBottom: 4 }}>
                {lost.title}
              </p>
              <p className="tiny mono">{lost.ref}</p>
            </div>
          </div>

          <ul className="evidence">
            {match.score.evidence.map((e) => (
              <li key={e}>
                <span className="tick" aria-hidden="true">
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                  >
                    <path d="M4 12.5l5 5L20 6.5" />
                  </svg>
                </span>
                {e}
              </li>
            ))}
          </ul>

          <div className="pair">
            <figure>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoSrc(lost)} alt={`Photo attached to the lost report: ${lost.title}`} />
              <figcaption>
                <span className="pair-tag">Lost</span>
                {lost.placeLabel}
              </figcaption>
            </figure>
            <figure>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoSrc(found)} alt={`Photo attached to the found report: ${found.title}`} />
              <figcaption>
                <span className="pair-tag found">Found</span>
                {found.placeLabel}
              </figcaption>
            </figure>
          </div>
        </div>

        <div>
          <AgentTrace
            lost={lost}
            found={found}
            score={{ total: match.score.total, evidence: match.score.evidence }}
          />

          <div className="card">
            <p className="label">Before handover</p>
            <p className="body-text" style={{ marginTop: 0 }}>
              Three questions, drawn from details the finder recorded but never published. Two correct answers
              and a claim code is issued.
            </p>
            <button className="btn primary mt16" onClick={() => router.push(`/verify/${match.id}`)}>
              Prove it is mine
            </button>
            <p className="note">
              The claimant is not told which answers were right. Failed attempts are logged against the
              device, and a second failure closes the case to that device.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
