"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Attempt } from "@/lib/models";
import { listAttempts, listItems } from "@/lib/repositories/board-repository";
import { shortDate, timeAgo } from "@/lib/format";
import PageBanner from "@/components/PageBanner";

export default function LogPage() {
  const [tries, setTries] = useState<Attempt[] | null>(null);
  const [titles, setTitles] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => {
      const [attempts, items] = await Promise.all([listAttempts(), listItems()]);
      setTries(attempts);
      const map: Record<string, string> = {};
      for (const i of items) map[i.id] = i.title;
      setTitles(map);
    })();
  }, []);

  const refused = (tries ?? []).filter((t) => t.outcome === "failed");
  const passed = (tries ?? []).filter((t) => t.outcome === "passed");

  return (
    <>
      <PageBanner eyebrow="Claim log" title="Every claim, on the record.">
        A refused claim is not an error. It is the proof that the item was never handed to the wrong person.
        Both sides can read this page.
      </PageBanner>

      <div className="stat-strip">
        <div>
          <b>{refused.length}</b>
          <span>refused</span>
        </div>
        <div>
          <b>{passed.length}</b>
          <span>passed</span>
        </div>
        <div>
          <b>{new Set(refused.map((r) => r.itemId)).size}</b>
          <span>items guarded</span>
        </div>
      </div>

      {tries === null && <p className="small mt16">Reading the log…</p>}

      {tries && tries.length === 0 && (
        <div className="card mt16 empty-state">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="section-illustration" src="/brand/claims-empty.webp" alt="" />
          <div>
          <p className="h3" style={{ marginTop: 0 }}>
            Nothing refused yet
          </p>
          <p className="small" style={{ marginBottom: 0 }}>
            When someone fails the owner questions, the attempt lands here with the questions they got wrong,
            and the finder can see that someone tried.
          </p>
          </div>
        </div>
      )}

      <ul className="log-list big">
        {(tries ?? []).map((t) => (
          <li key={t.id} data-outcome={t.outcome}>
            <div className="log-top">
              <span className={`log-tag ${t.outcome}`}>{t.outcome === "failed" ? "Refused" : "Passed"}</span>
              <span className="tiny">{timeAgo(t.at)}</span>
            </div>
            <Link href={`/case/${t.itemId}`} className="log-item">
              {t.itemTitle ?? titles[t.itemId] ?? "Case"}
            </Link>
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
            <p className="tiny" style={{ margin: "2px 0 0" }}>
              {shortDate(t.at)} · device {t.deviceId.slice(-6)}
            </p>
          </li>
        ))}
      </ul>

      <p className="note">
        A device that fails twice on the same item is closed out of it, and the case goes to the lost and
        found desk with proof of ownership.
      </p>
    </>
  );
}
