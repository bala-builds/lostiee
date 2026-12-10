"use client";

import { useState } from "react";
import type { Item } from "@/lib/models";
import { photoSrc } from "@/lib/services/photos/src";

/**
 * One report's photo.
 *
 * It loads from the bucket when the report has a key there, and falls back to
 * the copy inside the row if that image cannot be fetched, so a report never
 * shows a broken frame.
 */
export default function Photo({
  item,
  className,
  alt = "",
  eager = false,
}: {
  item: Pick<Item, "photo" | "photoKey">;
  className?: string;
  alt?: string;
  eager?: boolean;
}) {
  const [src, setSrc] = useState(() => photoSrc(item));
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      className={className}
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => {
        if (src !== item.photo) setSrc(item.photo);
      }}
    />
  );
}
