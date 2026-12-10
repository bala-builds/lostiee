"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { listClaims, listItems } from "@/lib/repositories/board-repository";
import { claimRecords, claimStats, type ClaimRecord } from "@/lib/services/verification/records";
import PageBanner from "@/components/PageBanner";

export default function TrustPage() {
  const [records, setRecords] = useState<ClaimRecord[] | null>(null);

  useEffect(() => {
    (async () => {
      const [claims, items] = await Promise.all([listClaims(), listItems()]);
      setRecords(claimRecords(claims, items));
    })();
  }, []);

  const stats = claimStats(records ?? []);

  return (
    <>
      <PageBanner eyebrow="Trust" title="Proof before handover.">
        Anyone can say a wallet is theirs. This is how the board keeps that honest.
      </PageBanner>

      <div className="stat">
        <div>
          <b>{stats.passed}</b>
          <span>verified</span>
        </div>
        <div>
          <b>{stats.failed}</b>
          <span>failed claims</span>
        </div>
        <div>
          <b>{stats.total}</b>
          <span>attempts</span>
        </div>
      </div>

      <hr className="divider" />

      <div className="section-head">
        <p className="label">Claim log</p>
      </div>

      {records && records.length === 0 && <p className="small">No claims yet.</p>}

      <div className="stack">
        {(records ?? []).map((r) => (
          <Link key={r.id} href={`/case/${r.itemId}`} className="card tight">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 14 }}>{r.title}</span>
              <span className={`badge ${r.outcome === "failed" ? "warn" : "match"}`}>
                {r.outcome === "failed" ? "failed" : "verified"}
              </span>
            </div>
            <p className="tiny" style={{ marginTop: 4 }}>
              {new Date(r.at).toLocaleString()} · {r.correctCount} of 3 matched
              {r.code ? ` · code ${r.code}` : ""} · device {r.deviceId.slice(0, 10)}
            </p>
          </Link>
        ))}
      </div>

      <hr className="divider" />
      <div className="card tight empty-state">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="section-illustration" src="/brand/trust-verification.webp" alt="" />
        <div>
          <p className="label">The rules</p>
          <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8, fontSize: 13.5 }}>
            <li>Two failed claims on the same item close it to that device.</li>
            <li>The claimant is never told which answer was right.</li>
            <li>The verifier never repeats what the finder recorded.</li>
            <li>A handover needs both a claim code and the finder&apos;s confirmation.</li>
          </ul>
        </div>
      </div>
    </>
  );
}
