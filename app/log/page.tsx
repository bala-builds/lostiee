"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listClaims, listItems } from "@/lib/repositories/board-repository";
import { shortDate, timeAgo } from "@/lib/format";
import { claimRecords, claimStats, type ClaimRecord } from "@/lib/services/verification/records";
import PageBanner from "@/components/PageBanner";

export default function LogPage() {
  const [records, setRecords] = useState<ClaimRecord[] | null>(null);

  useEffect(() => {
    (async () => {
      const [claims, items] = await Promise.all([listClaims(), listItems()]);
      setRecords(claimRecords(claims, items));
    })();
  }, []);

  const stats = claimStats(records ?? []);
  const refused = (records ?? []).filter((r) => r.outcome === "failed");

  return (
    <>
      <PageBanner eyebrow="Claim log" title="Every claim, on the record.">
        A refused claim is not an error. It is the proof that the item was never handed to the wrong person.
        Both sides can read this page.
      </PageBanner>

      <div className="stat-strip">
        <div>
          <b>{stats.failed}</b>
          <span>refused</span>
        </div>
        <div>
          <b>{stats.passed}</b>
          <span>passed</span>
        </div>
        <div>
          <b>{stats.guarded}</b>
          <span>items guarded</span>
        </div>
      </div>

      {records === null && <p className="small mt16">Reading the log…</p>}

      {records && records.length === 0 && (
        <div className="card mt16 empty-state">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="section-illustration" src="/brand/claims-empty.webp" alt="" />
          <div>
            <p className="h3" style={{ marginTop: 0 }}>
              Nothing refused yet
            </p>
            <p className="small" style={{ marginBottom: 0 }}>
              When someone fails the owner questions, the attempt lands here with the questions they got
              wrong, and the finder can see that someone tried.
            </p>
          </div>
        </div>
      )}

      {refused.length === 0 && records && records.length > 0 && (
        <p className="note">Every claim so far passed. Nothing has been refused.</p>
      )}

      <ul className="log-list big">
        {(records ?? []).map((r) => (
          <li key={r.id} data-outcome={r.outcome}>
            <div className="log-top">
              <span className={`log-tag ${r.outcome}`}>{r.outcome === "failed" ? "Refused" : "Passed"}</span>
              <span className="tiny">{timeAgo(r.at)}</span>
            </div>
            <Link href={`/case/${r.itemId}`} className="log-item">
              {r.title}
            </Link>
            <p className="small" style={{ margin: "4px 0 0" }}>
              {r.correctCount} of 3 owner questions matched.
            </p>
            {r.code && (
              <p className="tiny mono" style={{ margin: "2px 0 0" }}>
                code {r.code}
              </p>
            )}
            <p className="tiny" style={{ margin: "2px 0 0" }}>
              {shortDate(r.at)} · device {r.deviceId.slice(-6)}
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
