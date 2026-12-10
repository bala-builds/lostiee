const NAMED: { name: string; r: number; g: number; b: number }[] = [
  { name: "black", r: 20, g: 20, b: 22 },
  { name: "charcoal", r: 58, g: 58, b: 60 },
  { name: "grey", r: 130, g: 130, b: 132 },
  { name: "silver", r: 190, g: 192, b: 196 },
  { name: "white", r: 244, g: 243, b: 238 },
  { name: "cream", r: 230, g: 220, b: 198 },
  { name: "brown", r: 110, g: 74, b: 44 },
  { name: "tan", r: 190, g: 150, b: 105 },
  { name: "maroon", r: 110, g: 40, b: 42 },
  { name: "red", r: 190, g: 46, b: 40 },
  { name: "orange", r: 220, g: 128, b: 40 },
  { name: "yellow", r: 226, g: 200, b: 70 },
  { name: "olive", r: 120, g: 122, b: 60 },
  { name: "green", r: 52, g: 120, b: 70 },
  { name: "teal", r: 40, g: 120, b: 120 },
  { name: "blue", r: 44, g: 86, b: 170 },
  { name: "navy", r: 28, g: 42, b: 82 },
  { name: "purple", r: 110, g: 66, b: 140 },
  { name: "pink", r: 220, g: 140, b: 160 },
];

/** The plain-word name of a palette's dominant colour. */
export function colorName(r: number, g: number, b: number): string {
  let best = NAMED[0];
  let bestD = Infinity;
  for (const c of NAMED) {
    const d = (c.r - r) ** 2 + (c.g - g) ** 2 + (c.b - b) ** 2;
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best.name;
}

/** How far apart two palettes are, from 0 to 1. */
export function colorDistance(
  a: { r: number; g: number; b: number },
  b: { r: number; g: number; b: number }
): number {
  return Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2);
}
