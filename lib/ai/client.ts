"use client";

import type { Category, Item, ItemAttrs } from "@/lib/models";

export interface VisionResult {
  ok: boolean;
  reason?: string;
  data?: {
    category: string;
    colour: string;
    brand: string;
    marks: string[];
    title: string;
    description: string;
  };
  model?: string;
}

/** Turn a photo URL or data URL into a data URL the server can read. */
async function toDataUrl(photo: string): Promise<string | null> {
  if (photo.startsWith("data:")) return photo;
  try {
    const res = await fetch(photo);
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

/** Ask the server to read one photo, from the browser. */
export async function readPhoto(photo: string, hint?: string): Promise<VisionResult> {
  const dataUrl = await toDataUrl(photo);
  if (!dataUrl) return { ok: false, reason: "photo-unreadable" };
  try {
    const res = await fetch("/api/vision", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ photo: dataUrl, hint }),
    });
    return (await res.json()) as VisionResult;
  } catch {
    return { ok: false, reason: "network" };
  }
}

/** Turn a successful reading into item attributes, or null. */
export function attrsFrom(v: VisionResult): ItemAttrs | null {
  if (!v.ok || !v.data) return null;
  return {
    category: v.data.category,
    colour: v.data.colour,
    brand: v.data.brand,
    marks: v.data.marks,
    source: "model",
  };
}

export interface QuestionsResult {
  ok: boolean;
  reason?: string;
  questions: string[];
  model?: string;
}

/** Ask the server for three owner-only questions. */
export async function generateQuestions(input: {
  title: string;
  description: string;
  category: Category;
  colour?: string;
  brand?: string;
  marks?: string[];
  photo?: string;
}): Promise<QuestionsResult> {
  try {
    const res = await fetch("/api/questions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    });
    return (await res.json()) as QuestionsResult;
  } catch {
    return { ok: false, reason: "network", questions: [] };
  }
}

/**
 * Read the candidate photos too, so the vision signal is real on both sides of
 * a match instead of only on the report that was just made.
 */
export async function enrichCandidates(items: Item[], limit = 3): Promise<Item[]> {
  const out: Item[] = [];
  let used = 0;
  for (const item of items) {
    if (item.attrs || used >= limit) {
      out.push(item);
      continue;
    }
    const reading = await readPhoto(item.photo, item.title);
    const attrs = attrsFrom(reading);
    if (attrs) {
      used += 1;
      out.push({ ...item, attrs });
    } else {
      out.push(item);
    }
  }
  return out;
}
