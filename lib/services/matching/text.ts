const STOP = new Set(
  "a an the and or of in on at to for with my me i it its is was were be been this that near around by from about some something someone left lost found please help".split(
    " "
  )
);

const SYNONYMS: Record<string, string> = {
  grey: "gray",
  silvery: "silver",
  dark: "",
  light: "",
  small: "",
  little: "",
  big: "",
  large: "",
  blackish: "black",
  brownish: "brown",
  mobile: "phone",
  cellphone: "phone",
  airpods: "earbuds",
  buds: "earbuds",
  earphones: "earbuds",
  headphone: "earbuds",
  headphones: "earbuds",
  purse: "wallet",
  billfold: "wallet",
  idcard: "card",
  identification: "card",
  bagpack: "backpack",
  rucksack: "backpack",
  bottle: "flask",
  flask: "bottle",
  umbrella: "umbrella",
  brolly: "umbrella",
  keys: "key",
  keychain: "keychain",
};

/** Split text into the words worth comparing. */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .map((t) => SYNONYMS[t] ?? t)
    .filter((t) => t && t.length > 1 && !STOP.has(t))
    .map((t) => (t.length > 4 && t.endsWith("s") ? t.slice(0, -1) : t));
}

function idf(token: string, corpus: string[][]): number {
  const docs = corpus.length || 1;
  const df = corpus.filter((doc) => doc.includes(token)).length;
  return Math.log((docs + 1) / (df + 0.5));
}

/** Overlap between two descriptions, from 0 to 1. */
export function textSimilarity(a: string, b: string, corpus: string[] = []): number {
  const ta = tokenize(a);
  const tb = tokenize(b);
  if (!ta.length || !tb.length) return 0;
  const docs = corpus.map(tokenize);
  const universe = new Set([...ta, ...tb]);
  let shared = 0;
  let union = 0;
  for (const t of universe) {
    const w = idf(t, docs.length ? docs : [ta, tb]);
    union += w;
    if (ta.includes(t) && tb.includes(t)) shared += w;
  }
  return union > 0 ? shared / union : 0;
}

/** The words two descriptions have in common. */
export function sharedTokens(a: string, b: string): string[] {
  const tb = new Set(tokenize(b));
  return Array.from(new Set(tokenize(a))).filter((t) => tb.has(t) && t.length > 2);
}
