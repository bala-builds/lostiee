"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Steps from "@/components/Steps";
import type { Claim, ClaimAnswer, Item, Match, PrivateFact } from "@/lib/models";
import {
  getItem,
  getMatch,
  listAttempts,
  putAttempt,
  putClaim,
  putItem,
} from "@/lib/repositories/board-repository";
import { gradeAnswer, gradeClaim, makeClaimCode } from "@/lib/services/verification/claim";
import { questionsFor } from "@/lib/services/questions/bank";
import { deviceId, uid } from "@/lib/format";

type Msg = { who: "agent" | "me" | "system"; text: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function VerifyPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [ready, setReady] = useState(false);
  const [value, setValue] = useState("");
  const [verdict, setVerdict] = useState<Claim | null>(null);
  const [blocked, setBlocked] = useState(false);

  const facts = useRef<PrivateFact[]>([]);
  const answers = useRef<ClaimAnswer[]>([]);
  const idx = useRef(0);
  const [found, setFound] = useState<Item | null>(null);
  const match = useRef<Match | null>(null);
  const started = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const say = (text: string, who: Msg["who"] = "agent") => setMsgs((m) => [...m, { who, text }]);

  async function ask(i: number) {
    setTyping(true);
    await sleep(780);
    setTyping(false);
    say(facts.current[i].question);
    setReady(true);
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      const m = await getMatch(matchId);
      if (!m) return;
      match.current = m;
      const f = await getItem(m.foundId);
      if (!f) return;
      setFound(f);
      facts.current = f.privateFacts.length
        ? f.privateFacts
        : questionsFor(f.category).map((q) => ({ question: q, answer: "" }));

      const tries = (await listAttempts()).filter(
        (a) => a.itemId === f.id && a.deviceId === deviceId() && a.outcome === "failed"
      );
      if (tries.length >= 2) {
        setBlocked(true);
        say("This case is closed to this device. Two claims have already failed here.");
        say("Bring proof of ownership to the lost and found desk and ask for the duty officer.");
        return;
      }

      say("Three questions before anything changes hands. Answer from memory, not from the photo.");
      await ask(0);
    })();
    // The claim flow is set up once per match; `ask` only reads refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing]);

  async function finish() {
    const f = found;
    const m = match.current;
    if (!f || !m) return;
    const verdict = gradeClaim(answers.current);
    const { correctCount, passed } = verdict;
    const claim: Claim = {
      id: uid("cl_"),
      matchId: m.id,
      foundItemId: f.id,
      claimantName: "",
      answers: answers.current,
      correctCount,
      passed,
      code: passed ? makeClaimCode() : "",
      slot: "",
      status: passed ? "verified" : "rejected",
      createdAt: new Date().toISOString(),
      deviceId: deviceId(),
    };
    await putClaim(claim);
    await putAttempt({
      id: uid("at_"),
      itemId: f.id,
      itemTitle: f.title,
      deviceId: claim.deviceId,
      at: claim.createdAt,
      outcome: passed ? "passed" : "failed",
      correctCount,
      wrongQuestions: answers.current.filter((a) => !a.correct).map((a) => a.question),
    });
    if (passed) {
      await putItem({ ...f, status: "claimed" });
      say(`${correctCount} of 3 matched. Claim code issued.`);
    } else {
      say(`${correctCount} of 3 matched. This claim is closed and logged.`);
    }
    setVerdict(claim);
  }

  async function submit() {
    const text = value.trim();
    if (!text || !ready) return;
    setValue("");
    setReady(false);
    say(text, "me");

    const fact = facts.current[idx.current];
    answers.current.push(gradeAnswer(fact.question, text, fact.answer));

    setTyping(true);
    await sleep(640);
    setTyping(false);
    say("Noted.");

    if (idx.current + 1 < facts.current.length) {
      idx.current += 1;
      await ask(idx.current);
    } else {
      await finish();
    }
  }

  return (
    <div className="verify-col">
      <Link href="/cases" className="back">
        ← Leave
      </Link>
      <Steps current={2} />
      <h1 className="h1 page-title">Prove it is yours</h1>
      <p className="small" style={{ marginBottom: 16 }}>
        Three questions, set by the finder from details never shown on the case.
      </p>

      <div className="chat-panel">
        <div
          className="chat"
          ref={scrollRef}
          role="log"
          aria-live="polite"
          aria-label="Verification conversation"
        >
          {msgs.map((m, i) => (
            <div key={i} className={`bubble ${m.who}`}>
              {m.text}
            </div>
          ))}
          {typing && (
            <div className="bubble agent">
              <span className="typing">
                <i />
                <i />
                <i />
              </span>
            </div>
          )}
        </div>

        {verdict ? (
          <div className="card">
            <p className="label">{verdict.passed ? "Claim verified" : "Claim rejected"}</p>
            {verdict.passed ? (
              <>
                <p style={{ margin: "0 0 6px", fontSize: 14.5 }}>
                  Code <span className="mono ink">{verdict.code}</span> is yours. Take it to the lost and
                  found desk with your ID.
                </p>
                <Link className="btn primary mt16" href={`/handover/${verdict.id}`}>
                  Arrange the handover
                </Link>
              </>
            ) : (
              <>
                <p style={{ margin: "0 0 6px", fontSize: 14.5 }}>
                  The answers did not match what the finder recorded. This attempt is logged.
                </p>
                <p className="note">
                  One more failed attempt closes this case to this device. Bring proof of ownership to the
                  desk instead.
                </p>
                <Link className="btn mt16" href={`/case/${found?.id ?? ""}`}>
                  See the attempt on the case
                </Link>
                <Link className="btn ghost mt16" href="/cases">
                  Back to the board
                </Link>
              </>
            )}
          </div>
        ) : blocked ? (
          <Link className="btn" href="/trust">
            See the claim log
          </Link>
        ) : (
          <div className="composer">
            <input
              className="input"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") submit();
              }}
              placeholder={ready ? "Your answer" : "Wait for the question…"}
              disabled={!ready}
            />
            <button className="send" onClick={submit} disabled={!ready || !value.trim()} aria-label="Send">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <path d="M4 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
