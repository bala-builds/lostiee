const NUMBER_WORDS: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  eleven: "11",
  twelve: "12",
};

const COLOURS: Record<string, string> = {
  gray: "grey",
  grey: "grey",
  maroon: "dark red",
  navy: "dark blue",
  beige: "cream",
  ivory: "white",
  tan: "brown",
  khaki: "brown",
};

/** Lowercase, strip punctuation and fold number words, for comparison. */
export function normalise(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .map((w) => NUMBER_WORDS[w] ?? COLOURS[w] ?? w)
    .filter(Boolean)
    .join(" ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

/** How close an answer is to the finder's recorded truth, 0 to 1. */
export function answerSimilarity(answer: string, truth: string): number {
  const a = normalise(answer);
  const b = normalise(truth);
  if (!a || !b) return 0;
  if (a === b) return 1;

  const ta = new Set(a.split(" "));
  const tb = new Set(b.split(" "));
  let shared = 0;
  ta.forEach((t) => {
    if (tb.has(t)) shared += 1;
  });
  const jaccard = shared / (ta.size + tb.size - shared);

  const charScore = 1 - levenshtein(a, b) / Math.max(a.length, b.length);
  const containment = a.includes(b) || b.includes(a) ? 0.85 : 0;

  return Math.max(jaccard, charScore * 0.9, containment);
}

/** The similarity at which an answer counts as right. */
export const ANSWER_PASS = 0.5;
