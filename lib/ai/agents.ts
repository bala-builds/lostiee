import { generateJson, hasKey } from "./provider";

const SYSTEM = `Three agents work a campus lost and found case.
Lost Agent only sees what the owner reported.
Found Agent only sees what the finder recorded, including details the owner never published.
Verifier Agent compares the two and decides what must be checked before handover. It must never print a private detail the finder recorded, and it must never tell the claimant which answers were right.
Answer only with JSON. Write like a careful desk officer, not a chatbot.`;

export interface AgentTrace {
  lost: { reading: string; asks: string[] };
  found: { reading: string; held: string[] };
  verifier: { checks: string[]; decision: string };
}

export interface AgentInput {
  lost: { title: string; description: string; place: string; when: string };
  found: { title: string; description: string; place: string; when: string; privateCount: number };
  score: { total: number; evidence: string[] };
}

export async function runAgents(input: AgentInput) {
  if (!hasKey()) return { ok: false as const, reason: "no-key" };

  const parts = [
    {
      text: `OWNER'S REPORT (Lost Agent)
title: ${input.lost.title}
details: ${input.lost.description}
place and time: ${input.lost.place}, ${input.lost.when}

FINDER'S REPORT (Found Agent)
title: ${input.found.title}
details: ${input.found.description}
place and time: ${input.found.place}, ${input.found.when}
private answers recorded by the finder: ${input.found.privateCount}

FUSED SCORE
confidence: ${Math.round(input.score.total * 100)} percent
evidence: ${input.score.evidence.join(" | ")}

Return JSON:
{"lost": {"reading": one sentence on what the owner is claiming, "asks": [up to 2 short things the Lost Agent wants confirmed]},
 "found": {"reading": one sentence on what the finder is holding, "held": [up to 3 categories of detail the Found Agent is holding back, described WITHOUT the actual answers]},
 "verifier": {"checks": [exactly 3 short lines on what the Verifier will check before handover], "decision": one sentence on whether this goes to ownership questions now}}`,
    },
  ];

  const res = await generateJson<AgentTrace>(parts, { system: SYSTEM, temperature: 0.3 });
  if (!res.ok || !res.data) return { ok: false as const, reason: res.reason ?? "no-answer" };

  const d = res.data;
  const trace: AgentTrace = {
    lost: {
      reading: String(d.lost?.reading ?? "").slice(0, 240),
      asks: (d.lost?.asks ?? []).slice(0, 2).map((s) => String(s).slice(0, 120)),
    },
    found: {
      reading: String(d.found?.reading ?? "").slice(0, 240),
      held: (d.found?.held ?? []).slice(0, 3).map((s) => String(s).slice(0, 120)),
    },
    verifier: {
      checks: (d.verifier?.checks ?? []).slice(0, 3).map((s) => String(s).slice(0, 140)),
      decision: String(d.verifier?.decision ?? "").slice(0, 240),
    },
  };
  if (!trace.lost.reading || !trace.verifier.decision) {
    return { ok: false as const, reason: "incomplete" };
  }
  return { ok: true as const, data: trace, model: res.model };
}
