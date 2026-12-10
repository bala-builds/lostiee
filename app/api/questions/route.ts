import { NextResponse } from "next/server";
import { makeQuestions } from "@/lib/ai/questions";
import type { Category } from "@/lib/types";
import { CATEGORIES } from "@/lib/types";
import { cleanList, cleanText, isPhoto, readJson } from "@/lib/api/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const parsed = await readJson(req);
    if (!parsed.ok) return NextResponse.json({ ok: false, reason: parsed.reason }, { status: parsed.status });
    const body = parsed.data;
    const result = await makeQuestions(
      {
        title: cleanText(body.title, 120),
        description: cleanText(body.description, 400),
        category: pickCategory(body.category),
        colour: cleanText(body.colour, 60) || undefined,
        brand: cleanText(body.brand, 60) || undefined,
        marks: cleanList(body.marks),
      },
      isPhoto(body.photo) ? body.photo : undefined
    );
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json(
      { ok: false, reason: e instanceof Error ? e.message : "bad-request" },
      { status: 500 }
    );
  }
}

/** Anything that is not one of the known categories becomes "other". */
function pickCategory(value: unknown): Category {
  return CATEGORIES.some((c) => c.id === value) ? (value as Category) : "other";
}
