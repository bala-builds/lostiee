import { NextResponse } from "next/server";
import { runAgents, type AgentInput } from "@/lib/ai/agents";
import { readJson } from "@/lib/api/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const parsed = await readJson(req);
    if (!parsed.ok) return NextResponse.json({ ok: false, reason: parsed.reason }, { status: parsed.status });
    const body = parsed.data as unknown as AgentInput;
    if (!body?.lost || !body?.found) {
      return NextResponse.json({ ok: false, reason: "missing-reports" }, { status: 400 });
    }
    const result = await runAgents(body);
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json(
      { ok: false, reason: e instanceof Error ? e.message : "bad-request" },
      { status: 500 }
    );
  }
}
