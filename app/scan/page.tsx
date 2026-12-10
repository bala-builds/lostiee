"use client";

import Link from "next/link";
import { useState } from "react";
import TopBar from "@/components/TopBar";
import type { Claim, Item } from "@/lib/models";
import { getItem, listClaims, putClaim, putItem } from "@/lib/repositories/board-repository";

export default function ScanPage() {
  const [code, setCode] = useState("");
  const [claim, setClaim] = useState<Claim | null>(null);
  const [item, setItem] = useState<Item | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function look() {
    setError(null);
    const clean = code.trim().toUpperCase();
    const all = await listClaims();
    const found = all.find((c) => c.code === clean && c.passed);
    if (!found) {
      setError("No open claim with that code.");
      return;
    }
    setClaim(found);
    setItem((await getItem(found.foundItemId)) ?? null);
  }

  async function confirm() {
    if (!claim || !item) return;
    await putClaim({ ...claim, status: "handed_over" });
    await putItem({ ...item, status: "returned" });
    setDone(true);
  }

  return (
    <>
      <TopBar chip="Finder" />
      <Link href="/" className="back">
        ← Home
      </Link>
      <h1 className="h1" style={{ fontSize: 30, marginTop: 8 }}>
        Confirm the handover
      </h1>
      <p className="lede">
        Enter the code the owner shows you, or scan their code. This closes the case for both of you.
      </p>

      {done ? (
        <div className="card center">
          <p className="label">Case closed</p>
          <p className="h2">Handed over</p>
          <p className="small">
            {item?.title} is marked returned. The owner and you both get the confirmation.
          </p>
          <Link className="btn mt16" href="/cases">
            Back to the board
          </Link>
        </div>
      ) : (
        <>
          <div className="field">
            <p className="label">Claim code</p>
            <input
              className="input mono"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="TRC-0000"
              style={{ letterSpacing: "0.12em" }}
            />
          </div>
          {error && <p style={{ color: "#8a3a2a", fontSize: 13.5 }}>{error}</p>}
          {!claim ? (
            <button className="btn primary" onClick={look} disabled={code.trim().length < 6}>
              Look up the claim
            </button>
          ) : (
            <div className="card">
              <p className="label">Claim found</p>
              <p className="h3">{item?.title}</p>
              <p className="small">
                {claim.correctCount} of 3 answers matched · issued{" "}
                {new Date(claim.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
              <button className="btn primary mt16" onClick={confirm}>
                Hand the item over
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
