"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import PhotoInput from "@/components/PhotoInput";
import { CATEGORIES, type Category, type Item, type ItemAttrs, type Role, type WatchNotice } from "@/lib/types";
import { PLACES, placeById } from "@/lib/places";
import { computeSignature } from "@/lib/matching/image";
import { scorePair, MATCH_THRESHOLD } from "@/lib/matching/score";
import { listItems, putItem, putMatch, putNotice } from "@/lib/store/db";
import { SAMPLE_CASES } from "@/lib/store/seed";
import { questionsFor } from "@/lib/verify/questions";
import { attrsFrom, enrichCandidates, generateQuestions, readPhoto } from "@/lib/ai/client";
import { refFor, uid } from "@/lib/format";

function localNow() {
  const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
}

type AiState = "idle" | "reading" | "done" | "off";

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
  const [questions, setQuestions] = useState<string[]>(() => questionsFor("wallet"));
  const [answers, setAnswers] = useState<string[]>(["", "", ""]);
  const [attrs, setAttrs] = useState<ItemAttrs | null>(null);
  const [ai, setAi] = useState<AiState>("idle");
  const [aiNote, setAiNote] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The question bank follows the category until the model writes its own.
  useEffect(() => {
    if (attrs?.source === "model") return;
    setQuestions(questionsFor(category));
  }, [category, attrs?.source]);

  useEffect(() => {
    setAnswers((prev) => questions.map((_, i) => prev[i] ?? ""));
  }, [questions]);

  async function readWithAi(source: string, hint: string) {
    setAi("reading");
    setAiNote("");
    const reading = await readPhoto(source, hint);
    if (!reading.ok) {
      setAi("off");
      setAiNote(
        reading.reason === "no-key"
          ? "No model key on this deployment, so the photo is scored locally."
          : "The photo reader did not answer, so this report is scored locally."
      );
      return null;
    }
    const next = attrsFrom(reading);
    if (!next) {
      setAi("off");
      return null;
    }
    setAttrs(next);
    setAi("done");
    if (!title.trim() && reading.data?.title) setTitle(reading.data.title);
    if (!description.trim() && reading.data?.description) setDescription(reading.data.description);
    if (reading.data?.category) setCategory(reading.data.category as Category);
    setAiNote(
      [next.colour, next.brand, ...next.marks].filter(Boolean).join(" · ") || "Read by the vision model"
    );
    return next;
  }

  async function makeQuestions(reading: ItemAttrs | null) {
    if (role !== "found") return;
    const res = await generateQuestions({
      title: title.trim() || "Lost property",
      description: description.trim(),
      category,
      colour: reading?.colour,
      brand: reading?.brand,
      marks: reading?.marks,
      photo: photo ?? undefined,
    });
    if (res.ok && res.questions.length >= 3) {
      setQuestions(res.questions.slice(0, 3));
      setAnswers(["", "", ""]);
    }
  }

  function useSample(key: string) {
    const s = SAMPLE_CASES.find((c) => c.key === key);
    if (!s) return;
    setPhoto(s.photo);
    setTitle(s.title);
    setDescription(s.description);
    setCategory(s.category);
    setPlaceId(s.placeId);
    setAttrs(null);
    setQuestions(s.facts.map((f) => f[0]));
    const t = new Date(Date.now() - s.hoursAgo * 36e5 - new Date().getTimezoneOffset() * 60000);
    setWhen(t.toISOString().slice(0, 16));
    setAnswers(s.facts.map((f) => f[1]));
    if (!name) setName("Kiran Kumar");
    if (!contact) setContact("+91 90000 66778");
    if (photo !== s.photo) {
      void readWithAi(s.photo, s.title);
    }
  }

  async function submit() {
    setError(null);
    if (!photo) return setError("Add a photo first.");
    if (!title.trim()) return setError("Give it a one-line name.");
    if (role === "found" && answers.slice(0, questions.length).some((a) => !a.trim())) {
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
          role === "found" ? questions.map((q, i) => ({ question: q, answer: answers[i] ?? "" })) : [],
        attrs: attrs ?? undefined,
        status: "open",
        createdAt: new Date().toISOString(),
      };
      await putItem(item);

      const corpus = all.map((i) => `${i.title} ${i.description}`);
      const othersRaw = all.filter((i) => i.role !== role);
      // Read the other side's photos too when a key is present, so the vision
      // signal counts on both records rather than only on this one.
      const others = attrs ? await enrichCandidates(othersRaw, 3) : othersRaw;

      const scored = others
        .map((other) => ({
          other,
          score: role === "found" ? scorePair(other, item, corpus) : scorePair(item, other, corpus),
        }))
        .sort((a, b) => b.score.total - a.score.total);

      // Keep any vision readings we just made, so they are not paid for twice.
      for (const s of scored) {
        if (s.other.attrs && !othersRaw.find((o) => o.id === s.other.id)?.attrs) {
          await putItem(s.other);
        }
      }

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

        // A find wakes every report it matches: the best one and any others.
        if (role === "found") {
          await putNotice({
            id: uid("nt_"),
            lostId: best.other.id,
            foundId: item.id,
            matchId,
            lostTitle: best.other.title,
            foundTitle: item.title,
            at: new Date().toISOString(),
            read: false,
          });
          for (const s of scored) {
            if (s.score.total < MATCH_THRESHOLD) continue;
            if (s.other.id === best.other.id) continue;
            const extraId = uid("m_");
            await putMatch({
              id: extraId,
              lostId: s.other.id,
              foundId: item.id,
              score: s.score,
              createdAt: new Date().toISOString(),
            });
            const notice: WatchNotice = {
              id: uid("nt_"),
              lostId: s.other.id,
              foundId: item.id,
              matchId: extraId,
              lostTitle: s.other.title,
              foundTitle: item.title,
              at: new Date().toISOString(),
              read: false,
            };
            await putNotice(notice);
          }
        }
        router.push(`/match/${matchId}`);
        return;
      }

      // Nothing matched. A lost report stays open and watched.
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
      <h1 className="h1 page-title">
        {role === "lost" ? "Report what you lost" : "Log what you found"}
      </h1>
      <p className="lede">
        {role === "lost"
          ? "One photo, one line, where and when. Trace keeps checking new finds against it."
          : "One photo, one line, where and when. Then three questions only the real owner can answer."}
      </p>

      <div className="field">
        <p className="label">Photo</p>
        <PhotoInput
          value={photo}
          onChange={(next) => {
            setPhoto(next);
            setAttrs(null);
            if (next) void readWithAi(next, title).then((reading) => makeQuestions(reading));
          }}
        />
        {ai !== "idle" && (
          <div className="ai-strip" data-state={ai}>
            <span className="ai-dot" />
            <span>
              {ai === "reading" && "Reading the photo…"}
              {ai === "done" && `Read by the vision model · ${aiNote}`}
              {ai === "off" && aiNote}
            </span>
          </div>
        )}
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
          <div className="section-head">
            <p className="label">Owner-only questions</p>
            {photo && (
              <button
                type="button"
                className="linkish"
                onClick={() => void makeQuestions(attrs)}
              >
                Ask the model for three
              </button>
            )}
          </div>
          <p className="small" style={{ marginTop: -2, marginBottom: 14 }}>
            Answer these from the item itself. They never appear on the case, and the claimant is
            never told which answers were right.
          </p>
          {questions.map((q, i) => (
            <div className="field" key={`${q}-${i}`}>
              <p className="small q-label">
                <span className="q-num">{i + 1}</span>
                {q}
              </p>
              <input
                className="input"
                value={answers[i] ?? ""}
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

      {error && <p className="error-text">{error}</p>}

      <button className="btn primary" onClick={submit} disabled={busy}>
        {busy ? "Checking the board…" : role === "lost" ? "Report it lost" : "Log it found"}
      </button>
      <p className="note">
        In this demo the board lives on this device. Nothing is posted publicly.
      </p>
    </>
  );
}
