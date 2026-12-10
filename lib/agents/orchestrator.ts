import { getAiProvider, type AiProvider } from "@/lib/ai/provider";
import { BadRequest } from "@/lib/api/handler";
import type { AgentInput, AgentTrace } from "@/lib/models/agents";
import { LOST_RULES, lostBrief } from "./lost-agent";
import { FOUND_RULES, foundBrief } from "./found-agent";
import { VERIFIER_RULES, verifierBrief } from "./verifier-agent";

const SYSTEM = `Three agents work a campus lost and found case.
${LOST_RULES}
${FOUND_RULES}
${VERIFIER_RULES}
Answer only with JSON. Write like a careful desk officer, not a chatbot.`;

const ASK = `Return JSON:
{"lost": {"reading": one sentence on what the owner is claiming, "asks": [up to 2 short things the Lost Agent wants confirmed]},
 "found": {"reading": one sentence on what the finder is holding, "held": [up to 3 categories of detail the Found Agent is holding back, described WITHOUT the actual answers]},
 "verifier": {"checks": [exactly 3 short lines on what the Verifier will check before handover], "decision": one sentence on whether this goes to ownership questions now}}`;

/**
 * Run the three agents over one case: the Lost Agent reads the owner's report,
 * the Found Agent reads what the finder is holding, and the Verifier says what
 * must be checked before handover.
 *
 * Each agent's brief is built by its own module; this file only joins them,
 * calls the injected provider once, and cleans what comes back. A deployment
 * with no key gets `no-key` rather than an error, and the screen falls back to
 * its own copy.
 */
export async function runAgents(input: AgentInput, provider: AiProvider = getAiProvider()) {
  if (!provider.hasKey()) return { ok: false as const, reason: "no-key" };

  const parts = [
    {
      text: `${lostBrief(input.lost)}\n\n${foundBrief(input.found)}\n\n${verifierBrief(input.score)}\n\n${ASK}`,
    },
  ];

  const res = await provider.generateJson<AgentTrace>(parts, { system: SYSTEM, temperature: 0.3 });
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

/**
 * Read an agent request body into the shape the agents expect.
 *
 * The route hands over the parsed JSON and gets either a usable input or a
 * refusal, so no route carries its own copy of the rules.
 */
export function agentRequest(body: Record<string, unknown>): AgentInput {
  const lost = body.lost as AgentInput["lost"] | undefined;
  const found = body.found as AgentInput["found"] | undefined;
  if (!lost || !found) throw new BadRequest("missing-reports");
  return { lost, found, score: (body.score as AgentInput["score"]) ?? { total: 0, evidence: [] } };
}
