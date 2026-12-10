import { withJson } from "@/lib/api/handler";
import { makeQuestions, questionsRequest } from "@/lib/services/questions/generate-questions";

/** Question writing needs the Node runtime. */
export const runtime = "nodejs";
/** Each request is answered fresh, never cached. */
export const dynamic = "force-dynamic";

/** POST /api/questions: three owner-only questions. Parse, call the service, return. */
export async function POST(req: Request) {
  return withJson(req, async (body) => {
    const { item, photo } = questionsRequest(body);
    return makeQuestions(item, photo);
  });
}
