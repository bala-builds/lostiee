"use client";

import { useRef, useState } from "react";

/** The largest original we will even open; phones hand over a few megabytes. */
const MAX_SOURCE_BYTES = 12_000_000;
/** The longest side we keep, which is plenty for a case photo. */
const MAX_SIDE = 1280;
/** The encoded size we aim to stay under, so one photo never fills the bucket. */
const TARGET_CHARS = 820_000;

/** Re-encode one image until it fits, starting at the best quality we would keep. */
function encode(img: HTMLImageElement, side: number, quality: number): string {
  const scale = Math.min(1, side / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#fffcf7";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  }
  return canvas.toDataURL("image/jpeg", quality);
}

/** Downscale and re-encode a picked photo, so nothing large ever leaves the browser. */
async function shrink(file: File): Promise<string> {
  const raw = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  const img = document.createElement("img");
  img.src = raw;
  await new Promise((res) => (img.onload = res));
  for (const [side, quality] of [
    [MAX_SIDE, 0.82],
    [1080, 0.75],
    [900, 0.68],
    [720, 0.6],
  ]) {
    const out = encode(img, side, quality);
    if (out.length <= TARGET_CHARS) return out;
  }
  return encode(img, 640, 0.55);
}

export default function PhotoInput({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (dataUrl: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function pick(file: File) {
    setNote("");
    if (file.size > MAX_SOURCE_BYTES) {
      setNote("That photo is too large. Try one under 12 MB.");
      return;
    }
    setBusy(true);
    try {
      onChange(await shrink(file));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void pick(f);
        }}
      />
      {value ? (
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="photo-preview" src={value} alt="the item" />
          <button type="button" className="btn sm photo-change" onClick={() => inputRef.current?.click()}>
            Change photo
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="photo-input"
          onClick={() => inputRef.current?.click()}
          style={{ width: "100%" }}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#7b7466" strokeWidth="1.4">
            <rect x="3" y="6" width="18" height="14" rx="3" />
            <circle cx="12" cy="13" r="3.4" />
            <path d="M8 6l1.4-2h5.2L16 6" />
          </svg>
          <span style={{ fontSize: 14 }}>{busy ? "Reading photo…" : "Add a photo"}</span>
          <span className="tiny">One clear photo is enough</span>
        </button>
      )}
      {note && <p className="tiny" style={{ marginTop: 8 }}>{note}</p>}
    </div>
  );
}
