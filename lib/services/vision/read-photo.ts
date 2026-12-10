import { getAiProvider, splitDataUrl, type AiProvider, type ModelPart } from "@/lib/ai/provider";
import { BadRequest } from "@/lib/api/handler";
import { cleanText, isPhoto } from "@/lib/api/guard";
import { CATEGORY_IDS, asCategory, type Category } from "@/lib/models/category";

export interface VisionReading {
  category: string;
  colour: string;
  brand: string;
  marks: string[];
  title: string;
  description: string;
}

const SYSTEM = `You read photos of lost property on a college campus in Hyderabad, India.
Answer only with JSON. Be literal about what you can see; never invent a brand, a mark or a colour you cannot see.
Category must be one of: ${CATEGORY_IDS.join(", ")}.`;

/**
 * Read a photo and return the structured reading, or a reason it could not.
 *
 * A reading is cleaned before it leaves this module: a category off the list
 * becomes "other", and every string is capped, so nothing downstream has to
 * defend itself against a model that rambles.
 */
export async function readPhoto(photo: string, hint?: string, provider: AiProvider = getAiProvider()) {
  if (!provider.hasKey()) return { ok: false as const, reason: "no-key" };
  const image = splitDataUrl(photo);
  if (!image) return { ok: false as const, reason: "not-a-photo" };

  const parts: ModelPart[] = [
    {
      text: `Read this photo of ${hint?.trim() || "a lost or found item"}.
Return JSON with exactly these keys:
{"category": one id from the list,
 "colour": the main visible colour in plain words,
 "brand": the brand if it is legible, else "",
 "marks": up to 3 short phrases naming marks, wear, stickers, engravings or contents that are visible,
 "title": a one-line name a student would type, at most 6 words,
 "description": one or two sentences a finder would write, mentioning what is visible.}`,
    },
    { inline: image },
  ];

  const res = await provider.generateJson<VisionReading>(parts, { system: SYSTEM, temperature: 0.1 });
  if (!res.ok || !res.data) return { ok: false as const, reason: res.reason ?? "no-answer" };

  const raw = res.data;
  const category: Category = asCategory(raw.category);
  const clean: VisionReading = {
    category,
    colour: String(raw.colour ?? "").slice(0, 40),
    brand: String(raw.brand ?? "").slice(0, 40),
    marks: Array.isArray(raw.marks) ? raw.marks.slice(0, 3).map((m) => String(m).slice(0, 80)) : [],
    title: String(raw.title ?? "").slice(0, 80),
    description: String(raw.description ?? "").slice(0, 400),
  };
  return { ok: true as const, data: clean, model: res.model };
}

/** What a vision request carries once it has been checked. */
export interface VisionRequest {
  photo: string;
  hint?: string;
}

/**
 * Read a vision request body into a checked request.
 *
 * A missing or malformed photo is the caller's mistake, so it comes back as a
 * {@link BadRequest} with a reason the screen can show.
 */
export function visionRequest(body: Record<string, unknown>): VisionRequest {
  const photo = body.photo;
  if (!isPhoto(photo)) throw new BadRequest("no-photo");
  const hint = cleanText(body.hint, 200);
  return { photo, hint: hint || undefined };
}
