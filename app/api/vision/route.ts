import { NextResponse } from "next/server";
import { readPhoto } from "@/lib/ai/vision";
import { cleanText, isPhoto, readJson } from "@/lib/api/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await readJson(req);
    if (!body.ok) return NextResponse.json({ ok: false, reason: body.reason }, { status: body.status });
    const photo = body.data.photo;
    if (!isPhoto(photo)) return NextResponse.json({ ok: false, reason: "no-photo" }, { status: 400 });
    const hint = cleanText(body.data.hint, 200);
    const result = await readPhoto(photo, hint || undefined);
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json(
      { ok: false, reason: e instanceof Error ? e.message : "bad-request" },
      { status: 500 }
    );
  }
}
