export function timeAgo(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function refFor(n: number): string {
  return `LF-${String(n).padStart(4, "0")}`;
}

export function pct(n: number): string {
  return `${Math.round(n * 100)}`;
}

export function uid(prefix = ""): string {
  const rnd =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 10)
      : Math.random().toString(36).slice(2, 12);
  return prefix + rnd;
}

export function deviceId(): string {
  if (typeof window === "undefined") return "server";
  const key = "trace.device";
  let v = localStorage.getItem(key);
  if (!v) {
    v = uid("dev_");
    localStorage.setItem(key, v);
  }
  return v;
}
