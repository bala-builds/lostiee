"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import TopBar from "@/components/TopBar";
import PhotoInput from "@/components/PhotoInput";
import { CATEGORIES, type Category, type Item, type Role } from "@/lib/types";
import { PLACES, placeById } from "@/lib/places";
import { computeSignature } from "@/lib/matching/image";
import { scorePair, MATCH_THRESHOLD } from "@/lib/matching/score";
import { listItems, putItem, putMatch } from "@/lib/store/db";
import { SAMPLE_CASES } from "@/lib/store/seed";
import { questionsFor } from "@/lib/verify/questions";
import { refFor, uid } from "@/lib/format";

function localNow() {
  const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
}

export default function ReportPage() {
  const params = useParams<{ role: string }>();
  const router = useRouter();
  const role: Role = params.role === "found" ? "found" : "lost";

  const [photo, setPhoto] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category>("wallet");
  const [placeId, setPlaceId] = useState(PLACES[0].id);
  const [when, setWhen] = useState(localNow());
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [answers, setAnswers] = useState<string[]>(["", "", ""]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const questions = useMemo(() => questionsFor(category), [category]);

  function useSample(key: string) {
    const s = SAMPLE_CASES.find((c) => c.key === key);
    if (!s) return;
    setPhoto(s.photo);
    setTitle(s.title);
    setDescription(s.description);
    setCategory(s.category);
    setPlaceId(s.placeId);
    const t = new Date(Date.now() - s.hoursAgo * 36e5 - new Date().getTimezoneOffset() * 60000);
    setWhen(t.toISOString().slice(0, 16));
    setAnswers(s.facts.map((f) => f[1]));
    if (!name) setName("Kiran Kumar");
    if (!contact) setContact("+91 90000 66778");
  }

  async function submit() {
    setError(null);
    if (!photo) return setError("Add a photo first.");
    if (!title.trim()) return setError("Give it a one-line name.");
    if (role === "found" && answers.some((a) => !a.trim())) {
      return setError("Answer the three owner-only questions. They stay private.");
    }
    setBusy(true);
    try {
      const signature = await computeSignature(photo);
      const place = placeById(placeId);
      const all = await listItems();
      const item: Item = {
        id: uid("it_"),
        ref: refFor(100 + all.length + 1),
        role,
        title: title.trim(),
        description: description.trim(),
        category,
        placeId: place.id,
        placeLabel: place.label,
        lat: place.lat,
        lng: place.lng,
        occurredAt: new Date(when).toISOString(),
        photo,
        signature,
        contactName: name.trim() || "Anonymous",
        contactHandle: contact.trim(),
        privateFacts:
          role === "found" ? questions.map((q, i) => ({ question: q, answer: answers[i] })) : [],
        status: "open",
        createdAt: new Date().toISOString(),
      };
      await putItem(item);

      const others = all.filter((i) => i.role !== role);
      const corpus = all.map((i) => `${i.title} ${i.description}`);
      const scored = others
        .map((other) => ({
          other,
          score: role === "found" ? scorePair(other, item, corpus) : scorePair(item, other, corpus),
        }))
        .sort((a, b) => b.score.total - a.score.total);

      const best = scored[0];
      if (best && best.score.total >= MATCH_THRESHOLD) {
        const matchId = uid("m_");
        await putMatch({
          id: matchId,
          lostId: role === "lost" ? item.id : best.other.id,
          foundId: role === "found" ? item.id : best.other.id,
          score: best.score,
          createdAt: new Date().toISOString(),
        });
        await putItem({ ...item, status: "matched" });
        await putItem({ ...best.other, status: "matched" });
        router.push(`/match/${matchId}`);
        return;
      }
      router.push(`/case/${item.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <TopBar />
      <Link href="/" className="back">
        ← Back
      </Link>
      <h1 className="h1" style={{ fontSize: 34, marginTop: 8 }}>
        {role === "lost" ? "Report what you lost" : "Log what you found"}
      </h1>
      <p className="lede">
        {role === "lost"
          ? "One photo, one line, where and when. Trace keeps checking new finds against it."
          : "One photo, one line, where and when. Then three questions only the real owner can answer."}
      </p>

      <div className="field">
        <p className="label">Photo</p>
        <PhotoInput value={photo} onChange={setPhoto} />
        {role === "found" && (
          <div className="pill-row" style={{ marginTop: 12 }}>
            <span className="tiny" style={{ flexBasis: "100%", marginBottom: 2 }}>
              No photo handy? Use a sample case
            </span>
            {SAMPLE_CASES.map((s) => (
              <button key={s.key} className="chip" onClick={() => useSample(s.key)} type="button">
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="field">
        <p className="label">One line</p>
        <input
          className="input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={role === "lost" ? "Black leather wallet" : "Black leather wallet, found"}
        />
      </div>

      <div className="field">
        <p className="label">Details</p>
        <textarea
          className="textarea"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Colour, marks, what was inside, anything that narrows it down."
        />
      </div>

      <div className="field">
        <p className="label">What is it</p>
        <div className="chips">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              className="chip"
              data-on={category === c.id}
              onClick={() => setCategory(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <p className="label">Where</p>
        <div className="select-wrap">
          <select className="select" value={placeId} onChange={(e) => setPlaceId(e.target.value)}>
            {PLACES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <p className="label">When</p>
        <input
          className="input"
          type="datetime-local"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
        />
      </div>

      {role === "found" && (
        <>
          <hr className="divider" />
          <p className="label">Owner-only questions</p>
          <p className="small" style={{ marginTop: -2, marginBottom: 14 }}>
            Answer these from the item itself. They never appear on the case, and the claimant is
            never told which answers were right.
          </p>
          {questions.map((q, i) => (
            <div className="field" key={q}>
              <p className="small" style={{ marginBottom: 6 }}>
                {i + 1}. {q}
              </p>
              <input
                className="input"
                value={answers[i]}
                onChange={(e) =>
                  setAnswers((prev) => prev.map((a, idx) => (idx === i ? e.target.value : a)))
                }
                placeholder="What only the owner would say"
              />
            </div>
          ))}
        </>
      )}

      <hr className="divider" />
      <div className="field">
        <p className="label">Reach you at</p>
        <div className="stack">
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
          />
          <input
            className="input"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Phone or campus email"
          />
        </div>
      </div>

      {error && <p style={{ color: "#8a3a2a", fontSize: 13.5 }}>{error}</p>}

      <button className="btn primary" onClick={submit} disabled={busy}>
        {busy ? "Checking the board…" : role === "lost" ? "Report it lost" : "Log it found"}
      </button>
      <p className="note">
        In this demo the board lives on this device. Nothing is posted publicly.
      </p>
    </>
  );
}
