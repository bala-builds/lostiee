import type { ImageSignature, Palette } from "@/lib/models";
import { colorDistance } from "@/lib/services/matching/colors";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image could not be read"));
    img.src = src;
  });
}

function bitsToHex(bits: number[]): string {
  let hex = "";
  for (let i = 0; i < bits.length; i += 4) {
    const nibble = (bits[i] << 3) | (bits[i + 1] << 2) | (bits[i + 2] << 1) | bits[i + 3];
    hex += nibble.toString(16);
  }
  return hex;
}

function hamming(a: string, b: string): number {
  let d = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    d += (x & 1) + ((x >> 1) & 1) + ((x >> 2) & 1) + ((x >> 3) & 1);
  }
  return d + Math.abs(a.length - b.length) * 4;
}

function palette(pixels: Palette[]): Palette[] {
  const k = Math.min(5, pixels.length);
  // k-means++ seeding: start at the mean, then repeatedly take the point
  // furthest from every centre already chosen. Poor seeding reads a black
  // wallet as purple, which is exactly the kind of wrong that loses trust.
  const mean = pixels.reduce(
    (acc, p) => ({
      r: acc.r + p.r / pixels.length,
      g: acc.g + p.g / pixels.length,
      b: acc.b + p.b / pixels.length,
    }),
    { r: 0, g: 0, b: 0 }
  );
  const centers: { r: number; g: number; b: number }[] = [{ ...mean }];
  while (centers.length < k) {
    let best = pixels[0];
    let bestD = -1;
    for (const p of pixels) {
      let d = Infinity;
      for (const c of centers) d = Math.min(d, colorDistance(c, p));
      if (d > bestD) {
        bestD = d;
        best = p;
      }
    }
    centers.push({ r: best.r, g: best.g, b: best.b });
  }

  let assign = new Array(pixels.length).fill(0);
  for (let iter = 0; iter < 10; iter++) {
    const sums = centers.map(() => ({ r: 0, g: 0, b: 0, n: 0 }));
    pixels.forEach((p, i) => {
      let bi = 0;
      let bd = Infinity;
      centers.forEach((c, ci) => {
        const d = colorDistance(c, p) ** 2;
        if (d < bd) {
          bd = d;
          bi = ci;
        }
      });
      assign[i] = bi;
      sums[bi].r += p.r;
      sums[bi].g += p.g;
      sums[bi].b += p.b;
      sums[bi].n += 1;
    });
    sums.forEach((s, i) => {
      if (s.n > 0) centers[i] = { r: s.r / s.n, g: s.g / s.n, b: s.b / s.n };
    });
  }

  const counts = centers.map(() => 0);
  assign.forEach((ci) => (counts[ci] += 1));

  return centers.map((c, i) => ({ ...c, w: counts[i] / pixels.length })).sort((a, b) => b.w - a.w);
}

/** Fingerprint a photo: two perceptual hashes, a palette, aspect and brightness. */
export async function computeSignature(src: string): Promise<ImageSignature> {
  const img = await loadImage(src);
  const aspect = img.width / Math.max(1, img.height);

  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("canvas unavailable");
  ctx.drawImage(img, 0, 0, 32, 32);
  const { data } = ctx.getImageData(0, 0, 32, 32);

  const gray: number[] = [];
  const px: Palette[] = [];
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    gray.push(l);
    sum += l;
    px.push({ r, g, b, w: 1 });
  }
  const brightness = sum / gray.length / 255;

  // average hash: 8x8 blocks from the 32x32 grid
  const blocks: number[] = [];
  for (let by = 0; by < 8; by++) {
    for (let bx = 0; bx < 8; bx++) {
      let s = 0;
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          s += gray[(by * 4 + y) * 32 + (bx * 4 + x)];
        }
      }
      blocks.push(s / 16);
    }
  }
  const mean = blocks.reduce((a, b) => a + b, 0) / blocks.length;
  const ahashBits = blocks.map((v) => (v > mean ? 1 : 0));

  // difference hash: 9 columns x 8 rows, adjacent comparison
  const dhBits: number[] = [];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const left = blocks[y * 8 + x];
      const right = x === 7 ? blocks[y * 8 + x] : blocks[y * 8 + x + 1];
      dhBits.push(left > right ? 1 : 0);
    }
  }

  return {
    ahash: bitsToHex(ahashBits),
    dhash: bitsToHex(dhBits),
    palette: palette(px),
    aspect,
    brightness,
  };
}

/** How alike two fingerprints are, from 0 to 1. */
export function imageSimilarity(a: ImageSignature, b: ImageSignature): number {
  const aSim = 1 - hamming(a.ahash, b.ahash) / 64;
  const dSim = 1 - hamming(a.dhash, b.dhash) / 64;

  let palSum = 0;
  let palWeight = 0;
  for (const c of a.palette.slice(0, 4)) {
    let nearest = Infinity;
    for (const d of b.palette.slice(0, 4)) {
      nearest = Math.min(nearest, colorDistance(c, d));
    }
    palSum += (1 - Math.min(1, nearest / 200)) * c.w;
    palWeight += c.w;
  }
  const palSim = palWeight > 0 ? palSum / palWeight : 0;

  const aspectSim = 1 - Math.min(1, Math.abs(a.aspect - b.aspect) / 0.9);
  const brightSim = 1 - Math.min(1, Math.abs(a.brightness - b.brightness) / 0.45);

  const raw = 0.44 * aSim + 0.34 * dSim + 0.14 * palSim + 0.04 * aspectSim + 0.04 * brightSim;
  // hashes of unrelated photos still sit near 0.5, so stretch the useful band
  return Math.max(0, Math.min(1, (raw - 0.42) / 0.5));
}

/** The palette row that covers most of the image. */
export function dominantColor(sig: ImageSignature) {
  return sig.palette[0];
}
