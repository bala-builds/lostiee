"use client";

import { useEffect, useState } from "react";
import type { Attempt, Item } from "@/lib/models";
import { listAttempts, listClaims, listItems } from "@/lib/repositories/board-repository";
import PageBanner from "@/components/PageBanner";

export default function TrustPage() {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [verified, setVerified] = useState(0);

  useEffect(() => {
    (async () => {
      setAttempts(await listAttempts());
      setItems(await listItems());
      const claims = await listClaims();
      setVerified(claims.filter((c) => c.passed).length);
    })();
  }, []);

  const failed = attempts.filter((a) => a.outcome === "failed");
  const title = (id: string) => items.find((i) => i.id === id)?.title ?? "Unknown item";

  return (
    <>
      <PageBanner eyebrow="Trust" title="Proof before handover.">
        Anyone can say a wallet is theirs. This is how the board keeps that honest.
      </PageBanner>

      <div className="stat">
        <div>
          <b>{verified}</b>
          <span>verified</span>
        </div>
        <div>
          <b>{failed.length}</b>
          <span>failed claims</span>
        </div>
        <div>
          <b>{attempts.length}</b>
          <span>attempts</span>
        </div>
      </div>

      <hr className="divider" />

      <div className="section-head">
        <p className="label">Claim log</p>
      </div>

      {attempts.length === 0 && <p className="small">No claims yet.</p>}

      <div className="stack">
        {attempts.map((a) => (
          <div key={a.id} className="card tight">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 14 }}>{title(a.itemId)}</span>
              <span className={`badge ${a.outcome === "failed" ? "warn" : "match"}`}>
                {a.outcome === "failed" ? "failed" : "verified"}
              </span>
            </div>
            <p className="tiny" style={{ marginTop: 4 }}>
              {new Date(a.at).toLocaleString()} · device {a.deviceId.slice(0, 10)}
            </p>
          </div>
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
