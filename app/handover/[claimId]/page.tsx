"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import Steps from "@/components/Steps";
import type { Claim, Item } from "@/lib/models";
import { getClaim, getItem, putClaim } from "@/lib/repositories/board-repository";

const SLOTS = ["Today, 4:00 - 5:00 pm", "Today, 6:00 - 7:00 pm", "Tomorrow, 10:00 - 11:00 am"];

export default function HandoverPage() {
  const { claimId } = useParams<{ claimId: string }>();
  const [claim, setClaim] = useState<Claim | null>(null);
  const [item, setItem] = useState<Item | null>(null);
  const [qr, setQr] = useState<string>("");

  useEffect(() => {
    (async () => {
      const c = await getClaim(claimId);
      if (!c) return;
      setClaim(c);
      setItem((await getItem(c.foundItemId)) ?? null);
      const dataUrl = await QRCode.toDataURL(
        JSON.stringify({ v: 1, code: c.code, claim: c.id, item: c.foundItemId }),
        { margin: 1, width: 480, color: { dark: "#14120f", light: "#fffdf8" } }
      );
      setQr(dataUrl);
    })();
  }, [claimId]);

  async function pickSlot(slot: string) {
    if (!claim) return;
    const next = { ...claim, slot };
    setClaim(next);
    await putClaim(next);
  }

  if (!claim) {
    return <p className="small mt24">Loading claim…</p>;
  }

  return (
    <>
      <Link href="/cases" className="back">
        ← The board
      </Link>
      <Steps current={3} />
      <p className="eyebrow">Handover</p>
      <h1 className="h1 page-title">Claim issued</h1>
      <p className="lede">
        {claim.correctCount} of 3 answers matched. Show this code at the desk; the finder scans it to close
        the case.
      </p>

      <div className="split">
        <div className="ticket">
          <div className="ticket-top">
            <p className="label">Claim code</p>
            <p className="claim-code">{claim.code}</p>
            <p className="tiny">
              {item?.ref} · {item?.placeLabel}
            </p>
          </div>
          <div className="ticket-tear" aria-hidden="true" />
          {qr && (
            <div className="qr-wrap">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="handover code" />
            </div>
          )}
          <p className="tiny" style={{ marginTop: 12 }}>
            The finder scans this to confirm the handover. No personal details travel with it.
          </p>
        </div>

        <div>
          <div className="card">
            <p className="label">Pickup slot</p>
            <div className="stack">
              {SLOTS.map((s) => (
                <button key={s} className="slot" data-on={claim.slot === s} onClick={() => pickSlot(s)}>
                  <span>{s}</span>
                  <span className="slot-mark" aria-hidden="true" />
                </button>
              ))}
            </div>
            <p className="note">Lost and found desk, ground floor of the Central Library.</p>
          </div>

          <Link className="btn mt16" href="/scan">
            Finder: confirm this handover
          </Link>
        </div>
      </div>
    </>
  );
}
