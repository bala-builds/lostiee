import { NextResponse } from "next/server";
import { runAgents, type AgentInput } from "@/lib/ai/agents";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as AgentInput;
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
