"use client";

import { useMemo, useState } from "react";
import type { DisasterVariant } from "@/lib/variants/disaster";

type Req = {
  id: string;
  need: string;
  place: string;
  people: number;
  severity: number;
  hours: number;
  note: string;
  team?: string;
  status: "open" | "assigned" | "done";
};

function priority(r: Req) {
  const reasons: string[] = [];
  let score = 0;

  score += (r.severity / 5) * 0.45;
  reasons.push(`Severity ${r.severity} of 5`);

  const peopleScore = r.people === 0 ? 0.1 : Math.min(1, Math.log10(r.people + 1) / 3);
  score += peopleScore * 0.3;
  if (r.people > 0) reasons.push(`${r.people} people affected`);

  const waitScore = Math.min(1, r.hours / 6);
  score += waitScore * 0.25;
  if (r.hours > 0) reasons.push(`Waiting ${r.hours}h`);

  return { score: Math.round(Math.min(0.99, score) * 100), reasons };
}

export default function DisasterApp({ variant }: { variant: DisasterVariant }) {
  const [tab, setTab] = useState<"queue" | "intake" | "teams">("queue");
  const [reqs, setReqs] = useState<Req[]>(() =>
    variant.seeds.map((s, i) => ({
      id: `${variant.slug}-${i + 1}`,
      need: s[0],
      place: variant.places[s[1]] ?? variant.places[0],
      people: s[2],
      severity: s[3],
      hours: s[4],
      note: s[5],
      status: "open",
    })),
  );
  const [need, setNeed] = useState("");
  const [place, setPlace] = useState(variant.places[0]);
  const [people, setPeople] = useState("10");
  const [severity, setSeverity] = useState("4");
  const [log, setLog] = useState<string[]>([]);

  const ranked = useMemo(
    () =>
      [...reqs]
        .map((r) => ({ r, ...priority(r) }))
        .sort((a, b) => (a.r.status === "done" ? 1 : 0) - (b.r.status === "done" ? 1 : 0) || b.score - a.score),
    [reqs],
  );

  function assign(id: string, team: string) {
    setReqs((rs) => rs.map((r) => (r.id === id ? { ...r, team, status: "assigned" } : r)));
    setLog((l) => [`${team} assigned to ${reqs.find((r) => r.id === id)?.need ?? "request"}`, ...l].slice(0, 6));
  }

  function close(id: string) {
    setReqs((rs) => rs.map((r) => (r.id === id ? { ...r, status: "done" } : r)));
    setLog((l) => [`Closed: ${reqs.find((r) => r.id === id)?.need ?? "request"}`, ...l].slice(0, 6));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!need.trim()) return;
    const r: Req = {
      id: `${variant.slug}-n${reqs.length + 1}`,
      need: need.trim(),
      place,
      people: Number(people) || 0,
      severity: Math.min(5, Math.max(1, Number(severity) || 3)),
      hours: 0,
      note: "logged from the field",
      status: "open",
    };
    setReqs((rs) => [r, ...rs]);
    setNeed("");
    setTab("queue");
    setLog((l) => [`Logged: ${r.need}`, ...l].slice(0, 6));
  }

  const open = reqs.filter((r) => r.status !== "done").length;

  return (
    <main className="variant">
      <header className="vhead">
        <p className="vkind">Response desk</p>
        <h1>{variant.title}</h1>
        <p className="vblurb">{variant.blurb}</p>
      </header>

      <nav className="vtabs">
        {(["queue", "intake", "teams"] as const).map((t) => (
          <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>
            {t === "queue" ? `Queue (${open})` : t === "intake" ? "Intake" : "Resources"}
          </button>
        ))}
      </nav>

      {log.length > 0 && (
        <div className="vpanel tight">
          <h2>Activity</h2>
          <ul className="vlog">
            {log.map((l, i) => (
              <li key={`${l}-${i}`}>{l}</li>
            ))}
          </ul>
        </div>
      )}

      {tab === "queue" && (
        <section>
          {ranked.map(({ r, score, reasons }) => (
            <article key={r.id} className={`vmatch ${r.status === "done" ? "done" : ""}`}>
              <div className="vscore">{score}</div>
              <div>
                <h3>{r.need}</h3>
                <p className="vmeta">
                  {r.place} · {r.note}
                </p>
                <ul>
                  {reasons.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                <p className="vmeta">
                  Status: {r.status}
                  {r.team ? ` · ${r.team}` : ""}
                </p>
                <div className="vbtnrow">
                  {variant.resources.slice(0, 3).map((res) => (
                    <button key={res} className="vbtn ghost" onClick={() => assign(r.id, res)}>
                      Send {res}
                    </button>
                  ))}
                  {r.status !== "done" && (
                    <button className="vbtn" onClick={() => close(r.id)}>
                      Mark handled
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {tab === "intake" && (
        <section className="vpanel">
          <h2>Log a request</h2>
          <form onSubmit={submit}>
            <label>
              What is needed
              <input value={need} onChange={(e) => setNeed(e.target.value)} placeholder={variant.resources[0]} />
            </label>
            <label>
              Where
              <select value={place} onChange={(e) => setPlace(e.target.value)}>
                {variant.places.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              People affected
              <input value={people} onChange={(e) => setPeople(e.target.value)} inputMode="numeric" />
            </label>
            <label>
              Severity, 1 to 5
              <input value={severity} onChange={(e) => setSeverity(e.target.value)} inputMode="numeric" />
            </label>
            <button className="vbtn" type="submit">Add to queue</button>
          </form>
          <p className="vmeta">Priority is computed from severity, people affected and time waiting, and every number shows its reason.</p>
        </section>
      )}

      {tab === "teams" && (
        <section className="vpanel">
          <h2>Resources</h2>
          {variant.resources.map((res) => {
            const busy = reqs.filter((r) => r.team === res && r.status === "assigned").length;
            return (
              <article key={res} className="vrow">
                <div>
                  <h3>{res}</h3>
                  <p className="vmeta">{busy === 0 ? "free" : `committed to ${busy} request${busy > 1 ? "s" : ""}`}</p>
                </div>
                <span className={`vtag ${busy === 0 ? "ok" : ""}`}>{busy === 0 ? "free" : "busy"}</span>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
