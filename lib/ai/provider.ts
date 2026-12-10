/**
 * The only place that talks to the model provider. Everything else in the app
 * calls our own /api routes, so the key never leaves the server.
 *
 * Free tier only: Google Gemini, no card. If GEMINI_API_KEY is missing or the
 * provider refuses, callers fall back to the local logic instead of breaking.
 */

const MODELS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];
const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

export interface ModelPart {
  text?: string;
  inline?: { mimeType: string; data: string };
}

export interface ModelResult<T> {
  ok: boolean;
  data?: T;
  model?: string;
  reason?: string;
}

export function hasKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
}

/** Ask for JSON back. Returns the parsed object, or a reason it could not. */
export async function generateJson<T>(
  parts: ModelPart[],
  opts: { system?: string; temperature?: number } = {}
): Promise<ModelResult<T>> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { ok: false, reason: "no-key" };

  const body = {
    systemInstruction: opts.system ? { parts: [{ text: opts.system }] } : undefined,
    contents: [
      {
        role: "user",
        parts: parts.map((p) =>
          p.inline
            ? { inline_data: { mime_type: p.inline.mimeType, data: p.inline.data } }
            : { text: p.text ?? "" }
        ),
      },
    ],
    generationConfig: {
      temperature: opts.temperature ?? 0.2,
      responseMimeType: "application/json",
    },
  };

  let lastReason = "provider-error";
  for (const model of MODELS) {
    try {
      const res = await fetch(`${ENDPOINT}/${model}:generateContent?key=${encodeURIComponent(key)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
      });
      if (!res.ok) {
        lastReason = `http-${res.status}`;
        // 429/503: this model is busy, try the next one. 400/403: the key or the
        // request is wrong, so stop rather than hammer the rest.
        if (res.status === 400 || res.status === 403) break;
        continue;
      }
      const json = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
      const parsed = parseJson<T>(text);
      if (parsed) return { ok: true, data: parsed, model };
      lastReason = "unreadable-answer";
    } catch (e) {
      lastReason = e instanceof Error ? e.message : "network-error";
    }
  }
  return { ok: false, reason: lastReason };
}

function parseJson<T>(text: string): T | null {
  const trimmed = text.trim();
  const attempts = [trimmed];
  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first >= 0 && last > first) attempts.push(trimmed.slice(first, last + 1));
  for (const candidate of attempts) {
    try {
      return JSON.parse(candidate) as T;
    } catch {
      /* try the next shape */
    }
  }
  return null;
}

/** Split a data URL into the mime type and the base64 payload. */
export function splitDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}
