"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import CaseRow from "@/components/CaseRow";
import { useSession } from "@/hooks/useSession";
import type { Item, WatchNotice } from "@/lib/models";
import { listItems, listMatches, listNotices, markNoticeRead } from "@/lib/repositories/board-repository";
import { seedIfEmpty } from "@/lib/repositories/seed";
import { ownsItem } from "@/lib/services/session/session";
import { timeAgo } from "@/lib/format";

export default function Home() {
  const { session } = useSession();
  const [items, setItems] = useState<Item[] | null>(null);
  const [matched, setMatched] = useState(0);
  const [notices, setNotices] = useState<WatchNotice[]>([]);

  useEffect(() => {
    (async () => {
      await seedIfEmpty();
      const [all, matches, news] = await Promise.all([listItems(), listMatches(), listNotices()]);
      setItems(all);
      setMatched(matches.filter((m) => m.score.total >= 0.62).length);
      setNotices(news);
    })();
  }, []);

  const open = items?.filter((i) => i.status !== "returned") ?? [];
  const lost = open.filter((i) => i.role === "lost").length;
  const found = open.filter((i) => i.role === "found").length;
  const watching = (items ?? []).filter((i) => i.role === "lost" && i.status === "open");
  const unread = notices.filter((n) => !n.read);
  const latest = open[0];

  return (
    <>
      <section className="hero-panel">
        <div className="hero-copy">
          <p className="hero-eyebrow">Campus lost &amp; found</p>
          <h1 className="h1">
            Lost something?
            <br />
            Or found it?
          </h1>
          <p className="lede">
            One board for the whole campus. Report it once and Trace keeps looking, then proves the owner
            before anything changes hands.
          </p>
          <div className="hero-actions">
            <Link href="/report/found" className="btn light">
              I found something
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
              >
                <path d="M5 12h13M12 5l7 7-7 7" />
              </svg>
            </Link>
            <div className="hero-links">
              <Link href="/report/lost">I lost something</Link>
              <Link href="/cases">Browse the board</Link>
            </div>
          </div>
        </div>

        <aside className="hero-aside" aria-label={unread.length ? "Latest match" : "Latest on the board"}>
          <p className="eyebrow">{unread.length ? "Matched just now" : "Latest on the board"}</p>
          {latest ? (
            <>
              <p className="h3">{unread.length ? unread[0].lostTitle : latest.title}</p>
              <dl className="hero-tiles">
                <div className="hero-tile">
                  <dt>Where</dt>
                  <dd>{latest.placeLabel}</dd>
                </div>
                <div className="hero-tile">
                  <dt>Reported</dt>
                  <dd>{timeAgo(latest.occurredAt)}</dd>
                </div>
              </dl>
              <Link
                href={unread.length ? `/match/${unread[0].matchId}` : `/case/${latest.id}`}
                className="hero-link"
                onClick={() => {
                  if (!unread.length) return;
                  void markNoticeRead(unread[0].id);
                  setNotices((prev) => prev.map((n) => (n.id === unread[0].id ? { ...n, read: true } : n)));
                }}
              >
                {unread.length ? "See the match" : "Open the case"}
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                >
                  <path d="M5 12h13M12 5l7 7-7 7" />
                </svg>
              </Link>
            </>
          ) : (
            <p className="tiny">Nothing reported yet. Yours can be the first.</p>
          )}
        </aside>
      </section>

      <div className="stat-strip">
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
        <div>
          <b>{watching.length}</b>
          <span>watching</span>
        </div>
      </div>

      <div className="section-head">
        <h2 className="h2">Open cases</h2>
        <Link href="/cases">See all</Link>
      </div>

      <div className="cases">
        {items === null && <p className="small">Loading the board…</p>}
        {open.slice(0, 8).map((item) => (
          <CaseRow key={item.id} item={item} mine={ownsItem(session, item)} />
        ))}
      </div>

      <div className="split even mt16">
        <div>
          <div className="section-head">
            <h2 className="h2">On the watchlist</h2>
            <Link href="/cases">All reports</Link>
          </div>
          <div className="card tight">
            <p className="small" style={{ margin: "0 0 10px" }}>
              Lost reports with no match yet. Trace checks each new find against them and tells the owner when
              one lands.
            </p>
            {watching.length > 0 ? (
              <ul className="watch-list">
                {watching.slice(0, 4).map((w) => (
                  <li key={w.id}>
                    <Link href={`/case/${w.id}`}>
                      <span className="watch-dot" />
                      <span className="watch-title">{w.title}</span>
                      <span className="tiny">{w.placeLabel}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="small" style={{ margin: 0 }}>
                Nothing on the watchlist right now.
              </p>
            )}
          </div>
        </div>

        <div>
          <div className="section-head">
            <h2 className="h2">How a claim works</h2>
            <Link href="/trust">Why it holds</Link>
          </div>
          <div className="card tight">
            <ol className="steps-list">
              <li>Both sides post a photo, one line and where it happened.</li>
              <li>
                Trace fuses the photo, the words, the place and time and what the model reads into one score.
              </li>
              <li>
                Nothing changes hands until the claimant answers three questions drawn from details only the
                owner would know.
              </li>
            </ol>
            <p className="note">
              The finder never sees the answers, and the claimant never sees which answers were right.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
