import { getAiProvider, splitDataUrl, type AiProvider, type ModelPart } from "@/lib/ai/provider";
import { BadRequest } from "@/lib/api/handler";
import { cleanList, cleanText, isPhoto } from "@/lib/api/guard";
import { questionsFor } from "@/lib/services/questions/bank";
import { asCategory, type Category } from "@/lib/models";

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

/**
 * Three owner-only questions tailored to this item, or the built-in bank.
 *
 * The bank is the contract: a deployment with no key, or a model that answers
 * short, still hands back exactly three questions, so the finder is never
 * blocked by the model being unavailable.
 */
export async function makeQuestions(
  item: {
    title: string;
    description: string;
    category: Category;
    colour?: string;
    brand?: string;
    marks?: string[];
  },
  photo?: string,
  provider: AiProvider = getAiProvider()
) {
  const fallback = questionsFor(item.category);
  if (!provider.hasKey()) return { ok: false as const, reason: "no-key", questions: fallback };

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

  const res = await provider.generateJson<GeneratedQuestions>(parts, { system: SYSTEM, temperature: 0.4 });
  const list = res.data?.questions?.filter((q) => typeof q === "string" && q.trim().length > 8).slice(0, 3);
  if (!res.ok || !list || list.length < 3) {
    return { ok: false as const, reason: res.reason ?? "short-answer", questions: fallback };
  }
  return { ok: true as const, questions: list, model: res.model };
}

/** What a question request carries once it has been checked. */
export interface QuestionsRequest {
  item: {
    title: string;
    description: string;
    category: Category;
    colour?: string;
    brand?: string;
    marks?: string[];
  };
  photo?: string;
}

/**
 * Read a question request body into a checked request.
 *
 * Every string is cleaned and capped here, and an unknown category becomes
 * "other", so the service itself can trust what it is handed.
 */
export function questionsRequest(body: Record<string, unknown>): QuestionsRequest {
  if (!body || typeof body !== "object") throw new BadRequest("bad-body");
  return {
    item: {
      title: cleanText(body.title, 120),
      description: cleanText(body.description, 400),
      category: asCategory(body.category),
      colour: cleanText(body.colour, 60) || undefined,
      brand: cleanText(body.brand, 60) || undefined,
      marks: cleanList(body.marks),
    },
    photo: isPhoto(body.photo) ? body.photo : undefined,
  };
}
