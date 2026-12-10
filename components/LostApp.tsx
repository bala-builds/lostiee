"use client";

import { useMemo, useState } from "react";
import type { LostVariant } from "@/lib/variants/lost";

type Found = {
  id: string;
  title: string;
  place: string;
  colour: string;
  mark: string;
  contents: string;
  mine?: boolean;
};

type Attempt = { id: string; itemTitle: string; when: string; right: number; blocked: boolean };

type MatchRow = { item: Found; score: number; reasons: string[] };

function overlap(a: string, b: string) {
  const words = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3);
  const set = new Set(words(b));
  const hits = words(a).filter((w) => set.has(w));
  return { hits, ratio: hits.length === 0 ? 0 : Math.min(1, hits.length / 3) };
}

function scoreMatch(item: Found, q: { text: string; place: string; colour: string }): MatchRow {
  const reasons: string[] = [];
  let score = 0;

  const o = overlap(q.text, `${item.title} ${item.mark} ${item.contents}`);
  score += o.ratio * 0.4;
  if (o.ratio > 0) reasons.push(`Description overlaps on ${o.hits.slice(0, 3).join(", ")}`);

  const colourHit = q.colour.trim().length > 1 && item.colour.toLowerCase().includes(q.colour.trim().toLowerCase());
  score += colourHit ? 0.2 : 0;
  if (colourHit) reasons.push(`Colour matches (${item.colour})`);

  const placeHit = q.place === item.place;
  score += placeHit ? 0.25 : 0;
  if (placeHit) reasons.push(`Same place: ${item.place}`);

  const typeHit = q.text.toLowerCase().includes(item.title.toLowerCase().split(" ").slice(-1)[0]);
  score += typeHit ? 0.15 : 0;
  if (typeHit) reasons.push("Same kind of item");

  if (reasons.length === 0) reasons.push("No strong signal yet, only a place or a colour would help");

  return { item, score: Math.round(Math.min(0.97, score) * 100), reasons };
}

function questionsFor(item: Found) {
  return [
    {
      q: `What colour is it, exactly?`,
      a: item.colour,
      hint: "The finder recorded a colour.",
    },
    {
      q: `What detail would only the owner know about its condition or marking?`,
      a: item.mark,
      hint: "The finder noted a mark.",
    },
    {
      q: `What was inside or with it when it was found?`,
      a: item.contents,
      hint: "The finder listed the contents.",
    },
  ];
}

function judge(answer: string, truth: string) {
  const o = overlap(answer, truth);
  return o.ratio >= 0.34 || answer.trim().toLowerCase() === truth.trim().toLowerCase();
}

export default function LostApp({ variant }: { variant: LostVariant }) {
  const [tab, setTab] = useState<"report" | "board" | "claims">("board");
  const [found, setFound] = useState<Found[]>(() =>
    variant.seeds.map((s, i) => ({
      id: `${variant.slug}-${i + 1}`,
      title: s[0],
      place: variant.places[s[1]] ?? variant.places[0],
      colour: s[2],
      mark: s[3],
      contents: s[4],
    })),
  );
  const [text, setText] = useState("");
  const [place, setPlace] = useState(variant.places[0]);
  const [colour, setColour] = useState("");
  const [query, setQuery] = useState<{ text: string; place: string; colour: string } | null>(null);
  const [openItem, setOpenItem] = useState<Found | null>(null);
  const [answers, setAnswers] = useState<string[]>(["", "", ""]);
  const [result, setResult] = useState<null | { right: number; code?: string }>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [claimCode, setClaimCode] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const matches = useMemo(() => {
    if (!query) return [];
    return found
      .map((f) => scoreMatch(f, query))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }, [query, found]);

  function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setQuery({ text, place, colour });
    setTab("board");
    setNotice("Match computed against everything on the board.");
  }

  function addFound(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    const item: Found = {
      id: `${variant.slug}-f${found.length + 1}`,
      title: text.trim(),
      place,
      colour: colour || "unspecified",
      mark: "recorded at the desk",
      contents: "not listed",
      mine: true,
    };
    setFound((f) => [item, ...f]);
    setText("");
    setColour("");
    setNotice("Posted to the board. Anyone matching it will have to answer your questions.");
  }

  function verify() {
    if (!openItem) return;
    const qs = questionsFor(openItem);
    const right = qs.reduce((n, q, i) => n + (judge(answers[i] ?? "", q.a) ? 1 : 0), 0);
    const code = right >= 2 ? `TRC-${openItem.id.slice(-2).toUpperCase()}${Math.floor(100 + Math.random() * 899)}` : undefined;
    setResult({ right, code });
    if (code) {
      setClaimCode(code);
      setNotice("Claim code issued. Show it at the desk to collect.");
    } else {
      setAttempts((a) => [
        {
          id: `${openItem.id}-${a.length + 1}`,
          itemTitle: openItem.title,
          when: "just now",
          right,
          blocked: true,
        },
        ...a,
      ]);
      setNotice("Blocked. The finder can see that someone tried and failed.");
    }
  }

  const qs = openItem ? questionsFor(openItem) : [];

  return (
    <main className="variant">
      <header className="vhead">
        <p className="vkind">Lost and found</p>
        <h1>{variant.title}</h1>
        <p className="vblurb">{variant.blurb}</p>
      </header>

      <nav className="vtabs">
        {(["board", "report", "claims"] as const).map((t) => (
          <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>
            {t === "board" ? "Board" : t === "report" ? "Report" : `Claims${attempts.length ? ` (${attempts.length})` : ""}`}
          </button>
        ))}
      </nav>

      {notice && <p className="vnotice">{notice}</p>}

      {tab === "board" && (
        <section>
          {query && (
            <div className="vpanel">
              <h2>Matches for your report</h2>
              {matches.map((m) => (
                <article key={m.item.id} className="vmatch">
                  <div className="vscore">{m.score}%</div>
                  <div>
                    <h3>{m.item.title}</h3>
                    <p className="vmeta">{m.item.place}</p>
                    <ul>
                      {m.reasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                    <button className="vbtn" onClick={() => { setOpenItem(m.item); setAnswers(["", "", ""]); setResult(null); }}>
                      Prove it is mine
                    </button>
                  </div>
                </article>
              ))}
              {matches.length === 0 && <p className="vmeta">Nothing on the board yet.</p>}
            </div>
          )}

          <div className="vpanel">
            <h2>On the board</h2>
            {found.map((f) => (
              <article key={f.id} className="vrow">
                <div>
                  <h3>{f.title}</h3>
                  <p className="vmeta">
                    {f.place} · {f.colour}
                    {f.mine ? " · your post" : ""}
                  </p>
                </div>
                <button className="vbtn ghost" onClick={() => { setOpenItem(f); setAnswers(["", "", ""]); setResult(null); }}>
                  Claim
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === "report" && (
        <section className="vpanel">
          <h2>Report something</h2>
          <form onSubmit={query ? addFound : submitReport}>
            <label>
              What is it
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="black leather wallet" />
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
              Colour
              <input value={colour} onChange={(e) => setColour(e.target.value)} placeholder="black" />
            </label>
            <button className="vbtn" type="submit">
              {query ? "Post as found" : "Find my item"}
            </button>
            {query && (
              <button type="button" className="vbtn ghost" onClick={() => setQuery(null)}>
                Report a loss instead
              </button>
            )}
          </form>
          <p className="vmeta">
            Kinds of item handled here: {variant.cats.join(", ")}.
          </p>
        </section>
      )}

      {tab === "claims" && (
        <section className="vpanel">
          <h2>Claim log</h2>
          <p className="vmeta">Every failed attempt is shown here, so a finder is never left wondering.</p>
          {attempts.length === 0 && <p className="vmeta">No attempts yet.</p>}
          {attempts.map((a) => (
            <article key={a.id} className="vrow">
              <div>
                <h3>{a.itemTitle}</h3>
                <p className="vmeta">
                  {a.when} · {a.right} of 3 correct · blocked
                </p>
              </div>
              <span className="vtag">blocked</span>
            </article>
          ))}
          {claimCode && (
            <article className="vrow">
              <div>
                <h3>Claim issued</h3>
                <p className="vmeta">Code {claimCode}, show it at the desk.</p>
              </div>
              <span className="vtag ok">issued</span>
            </article>
          )}
        </section>
      )}

      {openItem && (
        <div className="vmodal">
          <div className="vpanel">
            <h2>{openItem.title}</h2>
            <p className="vmeta">{openItem.place}</p>
            {!result && (
              <form onSubmit={(e) => { e.preventDefault(); verify(); }}>
                {qs.map((q, i) => (
                  <label key={q.q}>
                    {q.q}
                    <input
                      value={answers[i]}
                      onChange={(e) => {
                        const next = [...answers];
                        next[i] = e.target.value;
                        setAnswers(next);
                      }}
                    />
                  </label>
                ))}
                <button className="vbtn" type="submit">Submit answers</button>
                <button type="button" className="vbtn ghost" onClick={() => setOpenItem(null)}>Cancel</button>
              </form>
            )}
            {result && (
              <div>
                {result.code ? (
                  <>
                    <p className="vok">Claim code {result.code}</p>
                    <p className="vmeta">Two of three correct. Take the code to the desk.</p>
                  </>
                ) : (
                  <>
                    <p className="vbad">Blocked: {result.right} of 3 correct.</p>
                    <p className="vmeta">The attempt is logged against this device and shown to the finder.</p>
                  </>
                )}
                <button className="vbtn" onClick={() => { setOpenItem(null); setResult(null); }}>Close</button>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
