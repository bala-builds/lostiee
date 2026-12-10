"use client";

import { useRef, useState } from "react";

export default function PhotoInput({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (dataUrl: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function pick(file: File) {
    setBusy(true);
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    // keep stored photos small enough for IndexedDB and fast hashing
    const img = document.createElement("img");
    img.src = dataUrl;
    await new Promise((res) => (img.onload = res));
    const max = 1000;
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
    onChange(canvas.toDataURL("image/jpeg", 0.82));
    setBusy(false);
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
          if (f) pick(f);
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
    </div>
  );
}
