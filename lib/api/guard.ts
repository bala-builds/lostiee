/**
 * Every route handler runs its body through this before touching it. The rules
 * are deliberately boring: JSON only, a hard byte cap, plain text trimmed and
 * capped, photos accepted only as base64 images of a known type.
 */
export const MAX_BODY_BYTES = 2_000_000;
export const MAX_TEXT = 500;
export const MAX_PHOTO_CHARS = 1_500_000;

const DATA_IMAGE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;

export type ReadResult =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; status: number; reason: string };

export function cleanText(value: unknown, max = MAX_TEXT): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

export function isPhoto(value: unknown): value is string {
  return typeof value === "string" && value.length <= MAX_PHOTO_CHARS && DATA_IMAGE.test(value);
}

export function cleanList(value: unknown, max = 8): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((v) => cleanText(v, 120)).filter(Boolean).slice(0, max);
}

export async function readJson(req: Request): Promise<ReadResult> {
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().includes("application/json")) {
    return { ok: false, status: 415, reason: "expected-json" };
  }
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return { ok: false, status: 413, reason: "body-too-large" };
  }
  let text: string;
  try {
    text = await req.text();
  } catch {
    return { ok: false, status: 400, reason: "unreadable-body" };
  }
  if (text.length > MAX_BODY_BYTES) return { ok: false, status: 413, reason: "body-too-large" };
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, status: 400, reason: "expected-object" };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400, reason: "bad-json" };
  }
}
