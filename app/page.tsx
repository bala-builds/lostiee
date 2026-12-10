"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import CaseRow from "@/components/CaseRow";
import type { Item, WatchNotice } from "@/lib/models";
import { listItems, listMatches, listNotices, markNoticeRead } from "@/lib/repositories/board-repository";
import { seedIfEmpty } from "@/lib/repositories/seed";
import { timeAgo } from "@/lib/format";

export default function Home() {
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

  return (
    <>
      <TopBar />

      <h1 className="h1 hero">
        Lost something?
        <br />
        Or found it?
      </h1>
      <p className="lede">
        One place for the whole campus. Report it once, and Trace keeps looking until it is back with the
        person who can prove it is theirs.
      </p>

      {unread.length > 0 && (
        <div className="notice-banner">
          <span className="notice-dot" />
          <div>
            <p className="notice-title">
              {unread.length === 1
                ? "A find just matched a report you are watching"
                : `${unread.length} finds matched reports you are watching`}
            </p>
            <p className="tiny" style={{ margin: "2px 0 0" }}>
              {unread[0].lostTitle} · {timeAgo(unread[0].at)}
            </p>
          </div>
          <Link
            href={`/match/${unread[0].matchId}`}
            className="notice-action"
            onClick={() => {
              void markNoticeRead(unread[0].id);
              setNotices((prev) => prev.map((n) => (n.id === unread[0].id ? { ...n, read: true } : n)));
            }}
          >
            See it
          </Link>
        </div>
      )}

      <div className="doors">
        <Link href="/report/lost" className="door">
          <span className="door-icon">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l4.5 4.5" />
            </svg>
          </span>
          <span className="door-body">
            <span className="door-title">I lost something</span>
            <span className="door-sub">Report it once, matches come to you</span>
          </span>
          <span className="arrow" aria-hidden="true">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <path d="M5 12h13M12 5l7 7-7 7" />
            </svg>
          </span>
        </Link>

        <Link href="/report/found" className="door primary">
          <span className="door-icon">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          <span className="door-body">
            <span className="door-title">I found something</span>
            <span className="door-sub">Log it and set the owner-only questions</span>
          </span>
          <span className="arrow" aria-hidden="true">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <path d="M5 12h13M12 5l7 7-7 7" />
            </svg>
          </span>
        </Link>
      </div>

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

      <div className="section-head" style={{ marginTop: 30 }}>
        <p className="label">Open cases</p>
        <Link href="/cases">See all</Link>
      </div>

      <div className="cases">
        {items === null && <p className="small">Loading the board…</p>}
        {open.slice(0, 5).map((item) => (
          <CaseRow key={item.id} item={item} />
        ))}
      </div>

      {watching.length > 0 && (
        <>
          <div className="section-head" style={{ marginTop: 26 }}>
            <p className="label">On the watchlist</p>
            <Link href="/cases">All reports</Link>
          </div>
          <div className="card tight">
            <p className="small" style={{ margin: "0 0 10px" }}>
              These lost reports have no match yet. Trace checks each new find against them, and tells the
              owner when one lands.
            </p>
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
          </div>
        </>
      )}

      <div className="section-head" style={{ marginTop: 26 }}>
        <p className="label">How a claim works</p>
        <Link href="/trust">Why it holds</Link>
      </div>
      <div className="card tight">
        <ol className="steps-list">
          <li>Both sides post a photo, one line and where it happened.</li>
          <li>
            Trace fuses the photo, the words, the place and time and what the model reads into one score.
          </li>
          <li>
            Nothing changes hands until the claimant answers three questions drawn from details only the owner
            would know.
          </li>
        </ol>
        <p className="note">
          The finder never sees the answers, and the claimant never sees which answers were right.
        </p>
      </div>
    </>
  );
}
