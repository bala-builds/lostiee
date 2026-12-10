"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { useSession } from "@/hooks/useSession";
import PhotoInput from "@/components/PhotoInput";
import { CATEGORIES, type Category, type ItemAttrs, type Role } from "@/lib/models";
import { PLACES, placeById } from "@/lib/places";
import { uploadPhoto } from "@/lib/repositories/photo-client";
import { computeSignature } from "@/lib/services/matching/image";
import { scorePair } from "@/lib/services/matching/score";
import { listItems, putItem, putMatch, putNotice } from "@/lib/repositories/board-repository";
import { SAMPLE_CASES } from "@/lib/repositories/seed";
import { questionsFor } from "@/lib/services/questions/bank";
import { enrichCandidates, generateQuestions, type VisionResult } from "@/lib/ai/client";
import { refFor, uid } from "@/lib/format";
import { buildItem, draftProblem } from "@/lib/services/reporting/draft";
import { submitReport, type ReportDeps } from "@/lib/services/reporting/submit-report";
import { usePhotoReader } from "@/hooks/usePhotoReader";

/** The local wall-clock value a datetime-local input expects. */
function localNow() {
  const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
}

/** The time a fresh report starts at: now, read once when the form opens. */
function startingTime(): string {
  return localNow();
}

/** The time a sample case happened, `hoursAgo` before now, as a local input value. */
function sampleTime(hoursAgo: number): string {
  const t = new Date(Date.now() - hoursAgo * 36e5 - new Date().getTimezoneOffset() * 60000);
  return t.toISOString().slice(0, 16);
}

/** What the report path needs from the outside world, wired to the real board. */
const deps: ReportDeps = {
  store: { listItems, putItem, putMatch, putNotice },
  score: scorePair,
  enrich: enrichCandidates,
  newId: uid,
  now: () => new Date().toISOString(),
};

export default function ReportPage() {
  const params = useParams<{ role: string }>();
  const router = useRouter();
  const { session } = useSession();
  const role: Role = params.role === "found" ? "found" : "lost";

  const [photo, setPhoto] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category>("wallet");
  const [placeId, setPlaceId] = useState(PLACES[0].id);
  // Read once, at mount: the form opens on the current local time.
  const [when, setWhen] = useState(startingTime);
  // Null means "nothing typed yet", so the signed-in person fills the field
  // without an effect copying their name into state behind the form.
  const [typedName, setTypedName] = useState<string | null>(null);
  const [typedContact, setTypedContact] = useState<string | null>(null);
  const name = typedName ?? session?.name ?? "";
  const contact = typedContact ?? session?.handle ?? "";
  // Questions come from the model when it has answered, and from the bank
  // otherwise. Derived, never copied into state, so the two cannot disagree.
  const [modelQuestions, setModelQuestions] = useState<string[] | null>(null);
  const questions = useMemo(() => modelQuestions ?? questionsFor(category), [modelQuestions, category]);

  // Answers are keyed by question, so a change of question cannot leave a stale
  // answer sitting under the wrong prompt.
  const [answersByQuestion, setAnswersByQuestion] = useState<Record<string, string>>({});
  const answers = questions.map((q) => answersByQuestion[q] ?? "");
  const setAnswer = (question: string, value: string) =>
    setAnswersByQuestion((prev) => ({ ...prev, [question]: value }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The reading fills whichever fields the person has not typed into yet.
  const onReading = useCallback((reading: VisionResult) => {
    const data = reading.data;
    if (!data) return;
    setTitle((prev) => (prev.trim() ? prev : (data.title ?? prev)));
    setDescription((prev) => (prev.trim() ? prev : (data.description ?? prev)));
    if (data.category) setCategory(data.category as Category);
  }, []);

  const reader = usePhotoReader(onReading);
  const attrs: ItemAttrs | null = reader.attrs;

  async function askModel(reading: ItemAttrs | null) {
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
      setModelQuestions(res.questions.slice(0, 3));
      setAnswersByQuestion({});
    }
  }

  function loadSample(key: string) {
    const s = SAMPLE_CASES.find((c) => c.key === key);
    if (!s) return;
    setPhoto(s.photo);
    setTitle(s.title);
    setDescription(s.description);
    setCategory(s.category);
    setPlaceId(s.placeId);
    reader.reset();
    setModelQuestions(s.facts.map((f) => f[0]));
    setWhen(sampleTime(s.hoursAgo));
    setAnswersByQuestion(Object.fromEntries(s.facts.map((f) => [f[0], f[1]])));
    if (!name) setTypedName("Kiran Kumar");
    if (!contact) setTypedContact("+91 90000 66778");
    if (photo !== s.photo) {
      void reader.read(s.photo, s.title);
    }
  }

  async function submit() {
    setError(null);
    const problem = draftProblem({ photo, title, role, questions, answers });
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    try {
      const signature = await computeSignature(photo as string);
      const stored = await uploadPhoto(photo as string);
      const place = placeById(placeId);
      const all = await listItems();
      const item = buildItem({
        id: uid("it_"),
        ref: refFor(100 + all.length + 1),
        role,
        title,
        description,
        category,
        place,
        occurredAt: new Date(when).toISOString(),
        photo: photo as string,
        photoKey: stored.key ?? undefined,
        signature,
        name,
        contact,
        ownerHandle: session?.handle,
        questions,
        answers,
        attrs,
        createdAt: new Date().toISOString(),
      });
      const outcome = await submitReport(item, deps);
      const next =
        outcome.matched && outcome.matchId ? `/match/${outcome.matchId}` : `/case/${outcome.itemId}`;
      router.push(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <Link href="/" className="back">
        ← Back
      </Link>
      <div className="page-head">
      <p className="eyebrow">{role === "lost" ? "Report" : "Log a find"}</p>
      <h1 className="h1 page-title">{role === "lost" ? "Report what you lost" : "Log what you found"}</h1>
      <p className="lede">
        {role === "lost"
          ? "One photo, one line, where and when. Trace keeps checking new finds against it."
          : "One photo, one line, where and when. Then three questions only the real owner can answer."}
      </p>

      </div>

      <div className="form-split">
        <div>
          <div className="field">
            <p className="label">Photo</p>
            <PhotoInput
              value={photo}
              onChange={(next) => {
                setPhoto(next);
                reader.reset();
                if (next) void reader.read(next, title).then((reading) => askModel(reading));
              }}
            />
            {reader.state !== "idle" && (
              <div className="ai-strip" data-state={reader.state}>
                <span className="ai-dot" />
                <span>
                  {reader.state === "reading" && "Reading the photo…"}
                  {reader.state === "done" && `Read by the vision model · ${reader.note}`}
                  {reader.state === "off" && reader.note}
                </span>
              </div>
            )}
            {role === "found" && (
              <div className="pill-row" style={{ marginTop: 12 }}>
                <span className="tiny" style={{ flexBasis: "100%", marginBottom: 2 }}>
                  No photo handy? Use a sample case
                </span>
                {SAMPLE_CASES.map((s) => (
                  <button key={s.key} className="chip" onClick={() => loadSample(s.key)} type="button">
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
        </div>

        <div>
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
                  <button type="button" className="linkish" onClick={() => void askModel(attrs)}>
                    Ask the model for three
                  </button>
                )}
              </div>
              <p className="small" style={{ marginTop: -2, marginBottom: 14 }}>
                Answer these from the item itself. They never appear on the case, and the claimant is never
                told which answers were right.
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
                    onChange={(e) => setAnswer(q, e.target.value)}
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
                onChange={(e) => setTypedName(e.target.value)}
                placeholder="Your name"
              />
              <input
                className="input"
                value={contact}
                onChange={(e) => setTypedContact(e.target.value)}
                placeholder="Phone or campus email"
              />
            </div>
          </div>

          {error && <p className="error-text">{error}</p>}

          <button className="btn primary" onClick={submit} disabled={busy}>
            {busy ? "Checking the board…" : role === "lost" ? "Report it lost" : "Log it found"}
          </button>
          <p className="note">
            {role === "found"
              ? "Your report goes to the shared campus board. The three answers above stay private, and the claimant is never told which ones were right."
              : "Your report goes to the shared campus board. Trace keeps checking new finds against it and tells you when one matches."}
          </p>
        </div>
      </div>
    </>
  );
}
