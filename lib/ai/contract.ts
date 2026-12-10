/**
 * What the app asks of a model, and nothing about who answers.
 *
 * Every module that needs a model depends on this interface, not on a
 * particular provider, so a test can substitute a stub and the app keeps
 * working with no key at all.
 */

/** One part of a prompt: text, or an inline image. */
export interface ModelPart {
  text?: string;
  inline?: { mimeType: string; data: string };
}

/** The result of asking a model for JSON: the parsed object, or why not. */
export interface ModelResult<T> {
  ok: boolean;
  data?: T;
  model?: string;
  reason?: string;
}

/** Knobs a caller may set on one request. */
export interface GenerateOptions {
  system?: string;
  temperature?: number;
}

/** A model that answers in JSON. Implementations must never throw. */
export interface AiProvider {
  /** Is a key configured on this deployment? */
  hasKey(): boolean;
  /** Ask for JSON back. Resolves to a reason instead of throwing. */
  generateJson<T>(parts: ModelPart[], opts?: GenerateOptions): Promise<ModelResult<T>>;
}

/** Split a data URL into the mime type and the base64 payload. */
export function splitDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}
