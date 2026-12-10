"use client";

import { useEffect } from "react";
import { seedIfEmpty } from "@/lib/store/seed";

export default function Boot() {
  useEffect(() => {
    seedIfEmpty().catch(() => {});
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
