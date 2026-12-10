import { test } from "node:test";
import assert from "node:assert/strict";
import type { AiProvider, GenerateOptions, ModelPart, ModelResult } from "@/lib/ai/contract";
import { runAgents, agentRequest } from "@/lib/agents/orchestrator";
import { lostBrief, LOST_RULES } from "@/lib/agents/lost-agent";
import { foundBrief, FOUND_RULES } from "@/lib/agents/found-agent";
import { verifierBrief, VERIFIER_RULES } from "@/lib/agents/verifier-agent";
import type { AgentInput, AgentTrace } from "@/lib/models/agents";

/**
 * The agents, tested with a stub provider.
 *
 * This is what dependency inversion buys: the whole agent path runs in a test
 * with no key, no network and no model, because the provider is a parameter.
 */

const INPUT: AgentInput = {
  lost: { title: "Black wallet", description: "leather, stitched", place: "Library", when: "9am" },
  found: {
    title: "Wallet found",
    description: "black leather",
    place: "Library",
    when: "3pm",
    privateCount: 3,
  },
  score: { total: 0.81, evidence: ["Colour matches", "Same place"] },
};

function stub(overrides: Partial<AgentTrace> = {}, hasKey = true) {
  const seen: { parts: ModelPart[]; opts?: GenerateOptions }[] = [];
  const provider: AiProvider = {
    hasKey: () => hasKey,
    async generateJson<T>(parts: ModelPart[], opts?: GenerateOptions): Promise<ModelResult<T>> {
      seen.push({ parts, opts });
      const trace: AgentTrace = {
        lost: { reading: "Owner claims a black wallet.", asks: ["Was it stitched?", "Any cards inside?"] },
        found: { reading: "Finder holds a black leather wallet.", held: ["Contents", "Stitching", "Cards"] },
        verifier: { checks: ["Colour", "Contents", "Place"], decision: "Go to ownership questions." },
        ...overrides,
      };
      return { ok: true, data: trace as unknown as T, model: "stub" };
    },
  };
  return { provider, seen };
}

test("the orchestrator returns a cleaned trace from the injected provider", async () => {
  const { provider, seen } = stub();
  const res = await runAgents(INPUT, provider);

  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.data.lost.reading, "Owner claims a black wallet.");
  assert.equal(res.data.verifier.checks.length, 3);
  assert.equal(seen.length, 1, "the three agents share one model call");
  assert.match(String(seen[0].opts?.system), /Lost Agent/);
  assert.match(String(seen[0].opts?.system), /Verifier Agent/);
});

test("the trace is capped so a chatty model cannot flood the screen", async () => {
  const { provider } = stub({
    lost: { reading: "x".repeat(400), asks: ["a", "b", "c", "d"] },
    found: { reading: "y", held: ["1", "2", "3", "4", "5"] },
    verifier: { checks: ["1", "2", "3", "4"], decision: "fine" },
  });
  const res = await runAgents(INPUT, provider);
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.data.lost.reading.length, 240);
  assert.equal(res.data.lost.asks.length, 2);
  assert.equal(res.data.found.held.length, 3);
  assert.equal(res.data.verifier.checks.length, 3);
});

test("an incomplete answer is refused rather than half-shown", async () => {
  const { provider } = stub({ verifier: { checks: ["one"], decision: "" } });
  const res = await runAgents(INPUT, provider);
  assert.equal(res.ok, false);
  if (res.ok) return;
  assert.equal(res.reason, "incomplete");
});

test("with no key the agents stand down instead of throwing", async () => {
  const { provider, seen } = stub({}, false);
  const res = await runAgents(INPUT, provider);
  assert.equal(res.ok, false);
  if (res.ok) return;
  assert.equal(res.reason, "no-key");
  assert.equal(seen.length, 0, "no model call is made without a key");
});

test("each agent is briefed only with what it is allowed to see", () => {
  const lost = lostBrief(INPUT.lost);
  assert.match(lost, /Black wallet/);
  assert.ok(!lost.includes("private answers"), "the Lost Agent never sees the finder's private answers");

  const found = foundBrief(INPUT.found);
  assert.match(found, /private answers recorded by the finder: 3/);

  const verifier = verifierBrief(INPUT.score);
  assert.match(verifier, /81 percent/);
  assert.match(verifier, /Colour matches/);

  for (const rule of [LOST_RULES, FOUND_RULES, VERIFIER_RULES]) assert.ok(rule.length > 20);
});

test("a request body without both reports is refused before any model call", () => {
  assert.throws(() => agentRequest({ lost: INPUT.lost }), /missing-reports/);
  const parsed = agentRequest({ lost: INPUT.lost, found: INPUT.found });
  assert.deepEqual(parsed.score, { total: 0, evidence: [] });
});
