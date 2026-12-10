import { NextResponse } from "next/server";
import { readPhoto } from "@/lib/ai/vision";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { photo?: string; hint?: string };
    if (!body.photo) return NextResponse.json({ ok: false, reason: "no-photo" }, { status: 400 });
    const result = await readPhoto(body.photo, body.hint);
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json(
      { ok: false, reason: e instanceof Error ? e.message : "bad-request" },
      { status: 500 }
    );
  }
}
