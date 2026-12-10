import { generateJson, hasKey, splitDataUrl, type ModelPart } from "./provider";
import { questionsFor } from "@/lib/verify/questions";
import type { Category } from "@/lib/types";

const SYSTEM = `You write ownership-check questions for a campus lost and found desk.
The finder is holding the item and has recorded private answers. The person claiming it must answer from memory.
Rules for every question:
- Ask about something the finder can see by turning the item over, but which is NOT in the public listing.
- Never repeat the colour, brand or marks already published, and never hint at the answer.
- One short sentence, plain English, no yes/no questions.
Answer only with JSON.`;

export interface GeneratedQuestions {
  questions: string[];
}

/** Three owner-only questions tailored to this item, or the built-in bank. */
export async function makeQuestions(
  item: { title: string; description: string; category: Category; colour?: string; brand?: string; marks?: string[] },
  photo?: string
) {
  const fallback = questionsFor(item.category);
  if (!hasKey()) return { ok: false as const, reason: "no-key", questions: fallback };

  const parts: ModelPart[] = [
    {
      text: `Item: ${item.title}
Category: ${item.category}
Public listing (already visible to everyone): ${item.description}
${item.colour ? `Main colour: ${item.colour}\n` : ""}${item.brand ? `Brand: ${item.brand}\n` : ""}${
        item.marks?.length ? `Marks the finder can see: ${item.marks.join("; ")}\n` : ""
      }
Write exactly 3 questions whose answers only the owner would know. They must be answerable in a few words.
Return JSON: {"questions": ["...", "...", "..."]}`,
    },
  ];
  const image = photo ? splitDataUrl(photo) : null;
  if (image) parts.push({ inline: image });

  const res = await generateJson<GeneratedQuestions>(parts, { system: SYSTEM, temperature: 0.4 });
  const list = res.data?.questions?.filter((q) => typeof q === "string" && q.trim().length > 8).slice(0, 3);
  if (!res.ok || !list || list.length < 3) {
    return { ok: false as const, reason: res.reason ?? "short-answer", questions: fallback };
  }
  return { ok: true as const, questions: list, model: res.model };
}
