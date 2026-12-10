import { NextResponse } from "next/server";
import { readJson } from "./guard";

/** A request the app refuses on purpose, with the status to answer with. */
export class BadRequest extends Error {
  status: number;

  constructor(reason: string, status = 400) {
    super(reason);
    this.name = "BadRequest";
    this.status = status;
  }
}

/**
 * The one place an API route's plumbing lives: read the body, run the service,
 * answer with JSON.
 *
 * Routes keep to parse, call a service and return. A service throws
 * {@link BadRequest} for anything the caller got wrong, and this maps it to a
 * status instead of every route repeating the same try/catch.
 */
export async function withJson(
  req: Request,
  run: (body: Record<string, unknown>) => Promise<unknown>
): Promise<NextResponse> {
  try {
    const parsed = await readJson(req);
    if (!parsed.ok) return NextResponse.json({ ok: false, reason: parsed.reason }, { status: parsed.status });
    const result = await run(parsed.data as Record<string, unknown>);
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof BadRequest) {
      return NextResponse.json({ ok: false, reason: e.message }, { status: e.status });
    }
    return NextResponse.json(
      { ok: false, reason: e instanceof Error ? e.message : "bad-request" },
      { status: 500 }
    );
  }
}
