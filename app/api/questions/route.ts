import { NextResponse } from "next/server";
import { makeQuestions } from "@/lib/ai/questions";
import type { Category } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      title?: string;
      description?: string;
      category?: Category;
      colour?: string;
      brand?: string;
      marks?: string[];
      photo?: string;
    };
    const result = await makeQuestions(
      {
        title: body.title ?? "",
        description: body.description ?? "",
        category: (body.category ?? "other") as Category,
        colour: body.colour,
        brand: body.brand,
        marks: body.marks,
      },
      body.photo
    );
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json(
      { ok: false, reason: e instanceof Error ? e.message : "bad-request" },
      { status: 500 }
    );
  }
}
