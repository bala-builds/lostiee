import type { AiProvider, GenerateOptions, ModelPart, ModelResult } from "@/lib/ai/contract";
import { geminiProvider } from "@/lib/ai/gemini";

/**
 * Which model the app talks to, in one place.
 *
 * Modules take an {@link AiProvider} as a parameter and default to this one, so
 * production gets Gemini while a test passes its own stub. Swapping providers
 * is one call to {@link setAiProvider}; nothing else changes.
 */
let current: AiProvider = geminiProvider;

/** Point the app at a different model. Used by tests and by future providers. */
export function setAiProvider(provider: AiProvider): void {
  current = provider;
}

/** The provider every module gets when it is not handed one. */
export function getAiProvider(): AiProvider {
  return current;
}

/** Is a key configured on this deployment? */
export function hasKey(): boolean {
  return current.hasKey();
}

/** Ask the configured provider for JSON. */
export function generateJson<T>(parts: ModelPart[], opts: GenerateOptions = {}): Promise<ModelResult<T>> {
  return current.generateJson<T>(parts, opts);
}

export type { AiProvider, GenerateOptions, ModelPart, ModelResult } from "@/lib/ai/contract";
export { splitDataUrl } from "@/lib/ai/contract";
