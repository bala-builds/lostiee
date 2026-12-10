"use client";

import { useCallback, useState } from "react";
import type { ItemAttrs } from "@/lib/models";
import { attrsFrom, readPhoto, type VisionResult } from "@/lib/ai/client";

/** Where the photo reader is: not started, reading, read, or unavailable. */
export type PhotoReaderState = "idle" | "reading" | "done" | "off";

/** What a screen gets back from {@link usePhotoReader}. */
export interface PhotoReader {
  attrs: ItemAttrs | null;
  state: PhotoReaderState;
  note: string;
  /** Read a photo, then hand the reading to the screen's own callback. */
  read(source: string, hint?: string): Promise<ItemAttrs | null>;
  /** Forget the last reading, for when the photo changes. */
  reset(): void;
}

/**
 * The photo-reading half of the report screen.
 *
 * Kept in a hook so the screen stays about layout: this owns the in-flight
 * state, the human-readable note, and the fallback when the deployment has no
 * key. `onReading` lets the caller fill its own fields without the hook
 * needing to know which fields exist.
 */
export function usePhotoReader(onReading?: (reading: VisionResult, attrs: ItemAttrs) => void): PhotoReader {
  const [attrs, setAttrs] = useState<ItemAttrs | null>(null);
  const [state, setState] = useState<PhotoReaderState>("idle");
  const [note, setNote] = useState("");

  const reset = useCallback(() => {
    setAttrs(null);
  }, []);

  const read = useCallback(
    async (source: string, hint = "") => {
      setState("reading");
      setNote("");
      const reading = await readPhoto(source, hint);
      if (!reading.ok) {
        setState("off");
        setNote(
          reading.reason === "no-key"
            ? "No model key on this deployment, so the photo is scored locally."
            : "The photo reader did not answer, so this report is scored locally."
        );
        return null;
      }
      const next = attrsFrom(reading);
      if (!next) {
        setState("off");
        return null;
      }
      setAttrs(next);
      setState("done");
      setNote(
        [next.colour, next.brand, ...next.marks].filter(Boolean).join(" · ") || "Read by the vision model"
      );
      onReading?.(reading, next);
      return next;
    },
    [onReading]
  );

  return { attrs, state, note, read, reset };
}
