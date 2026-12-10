import { withJson } from "@/lib/api/handler";
import { agentRequest, runAgents } from "@/lib/agents/orchestrator";

/** The agent call needs the Node runtime. */
export const runtime = "nodejs";
/** Each request is answered fresh, never cached. */
export const dynamic = "force-dynamic";

/** POST /api/agents: the three agents over one case. Parse, call the service, return. */
export async function POST(req: Request) {
  return withJson(req, async (body) => runAgents(agentRequest(body)));
}
