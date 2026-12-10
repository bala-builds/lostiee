"use client";

import { useEffect, useState } from "react";
import type { Item } from "@/lib/models";

interface Trace {
  lost: { reading: string; asks: string[] };
  found: { reading: string; held: string[] };
  verifier: { checks: string[]; decision: string };
}

/**
 * The three agents, on the record. Lost reads only the owner's report, Found
 * holds the private answers, Verifier decides what gets checked. When no model
 * key is configured this card simply does not appear.
 */
export default function AgentTrace({
  lost,
  found,
  score,
}: {
  lost: Item;
  found: Item;
  score: { total: number; evidence: string[] };
}) {
  const [trace, setTrace] = useState<Trace | null>(null);
  const [state, setState] = useState<"loading" | "done" | "off">("loading");

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const res = await fetch("/api/agents", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            lost: {
              title: lost.title,
              description: lost.description,
              place: lost.placeLabel,
              when: new Date(lost.occurredAt).toISOString(),
            },
            found: {
              title: found.title,
              description: found.description,
              place: found.placeLabel,
              when: new Date(found.occurredAt).toISOString(),
              privateCount: found.privateFacts.length,
            },
            score: { total: score.total, evidence: score.evidence },
          }),
        });
        const json = (await res.json()) as { ok: boolean; data?: Trace };
        if (!live) return;
        if (json.ok && json.data) {
          setTrace(json.data);
          setState("done");
        } else {
          setState("off");
        }
      } catch {
        if (live) setState("off");
      }
    })();
    return () => {
      live = false;
    };
    // Re-run only when the case changes; the rest of the props feed the request
    // that is built inside the effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lost.id, found.id]);

  if (state === "off") return null;

  return (
    <div className="card agents">
      <div className="row-between">
        <p className="label" style={{ margin: 0 }}>
          Three agents, one case
        </p>
        <span className="tiny">{state === "loading" ? "working…" : "model-backed"}</span>
      </div>

      {state === "loading" && (
        <div className="agent-skeleton">
          <span />
          <span />
          <span />
        </div>
      )}

      {trace && (
        <div className="agent-grid">
          <div className="agent">
            <p className="agent-name">Lost agent</p>
            <p className="agent-line">{trace.lost.reading}</p>
            {trace.lost.asks.length > 0 && (
              <p className="agent-sub">Wants confirmed: {trace.lost.asks.join(" · ")}</p>
            )}
          </div>
          <div className="agent">
            <p className="agent-name">Found agent</p>
            <p className="agent-line">{trace.found.reading}</p>
            {trace.found.held.length > 0 && (
              <p className="agent-sub">Holding back: {trace.found.held.join(" · ")}</p>
            )}
          </div>
          <div className="agent">
            <p className="agent-name">Verifier</p>
            <ul className="agent-checks">
              {trace.verifier.checks.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <p className="agent-sub">{trace.verifier.decision}</p>
          </div>
        </div>
      )}
    </div>
  );
}
