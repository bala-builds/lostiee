import type { Item } from "@/lib/types";
import { computeSignature } from "@/lib/matching/image";
import { placeById } from "@/lib/places";
import { getMeta, listItems, putItem, putMatch, setMeta } from "./db";
import { scorePair, MATCH_THRESHOLD } from "@/lib/matching/score";
import { uid } from "@/lib/format";

const HOUR = 36e5;
const now = () => Date.now();

function iso(hoursAgo: number) {
  return new Date(now() - hoursAgo * HOUR).toISOString();
}

async function signatureOf(url: string) {
  return computeSignature(url);
}

interface SeedSpec {
  ref: string;
  role: "lost" | "found";
  title: string;
  description: string;
  category: Item["category"];
  placeId: string;
  hoursAgo: number;
  photo: string;
  contactName: string;
  contactHandle: string;
  facts: [string, string][];
}

const SPECS: SeedSpec[] = [
  {
    ref: "LF-0101",
    role: "lost",
    title: "Black leather wallet",
    description:
      "Black leather wallet, quite worn at the fold, notes and a couple of cards inside. Last used in the library reading room.",
    category: "wallet",
    placeId: "library",
    hoursAgo: 16,
    photo: "/samples/wallet-lost.jpg",
    contactName: "Ravi Teja",
    contactHandle: "+91 90000 11223",
    facts: [],
  },
  {
    ref: "LF-0102",
    role: "lost",
    title: "White earbuds case",
    description:
      "White wireless earbuds in the case, small scuff on the lid. Left behind after a match at the sports complex.",
    category: "earbuds",
    placeId: "sports",
    hoursAgo: 20,
    photo: "/samples/earbuds-lost.jpg",
    contactName: "Arjun Menon",
    contactHandle: "+91 90000 44556",
    facts: [],
  },
  {
    ref: "LF-0103",
    role: "lost",
    title: "Blue patterned umbrella",
    description:
      "Folding umbrella with blue and red raindrop print, black handle and a wrist strap. Left near the bus bay.",
    category: "other",
    placeId: "busbay",
    hoursAgo: 30,
    photo: "/samples/umbrella-lost.jpg",
    contactName: "Sneha Reddy",
    contactHandle: "+91 90000 77889",
    facts: [],
  },
  {
    ref: "LF-0104",
    role: "lost",
    title: "Bunch of keys with a red Swiss knife",
    description:
      "Around eight keys on two rings, with a red Swiss Army knife attached. Bike key has a black head.",
    category: "keys",
    placeId: "parking",
    hoursAgo: 9,
    photo: "/samples/keys-lost.jpg",
    contactName: "Divya Nair",
    contactHandle: "+91 90000 33445",
    facts: [],
  },
  {
    ref: "LF-0105",
    role: "found",
    title: "Folding umbrella, blue print",
    description:
      "Found a folding umbrella with a blue and red raindrop pattern near the canteen steps. Handle is black, strap still attached.",
    category: "other",
    placeId: "canteen",
    hoursAgo: 6,
    photo: "/samples/umbrella-found.jpg",
    contactName: "Kiran Kumar",
    contactHandle: "+91 90000 66778",
    facts: [
      ["What colour is the inside lining?", "dark blue with thin white stripes"],
      ["What is in the front pocket right now?", "nothing, it has no pocket, there is a small fabric loop inside"],
      ["Is there a scratch, mark or engraving anywhere? Where?", "a small tear on the sleeve near the handle end"],
    ],
  },
];

export async function seedIfEmpty(): Promise<void> {
  const seeded = await getMeta("seeded");
  if (seeded) return;
  const existing = await listItems();
  if (existing.length > 0) {
    await setMeta("seeded", "yes");
    return;
  }
  for (const spec of SPECS) {
    const place = placeById(spec.placeId);
    const item: Item = {
      id: `seed-${spec.ref}`,
      ref: spec.ref,
      role: spec.role,
      title: spec.title,
      description: spec.description,
      category: spec.category,
      placeId: place.id,
      placeLabel: place.label,
      lat: place.lat,
      lng: place.lng,
      occurredAt: iso(spec.hoursAgo),
      photo: spec.photo,
      signature: await signatureOf(spec.photo),
      contactName: spec.contactName,
      contactHandle: spec.contactHandle,
      privateFacts: spec.facts.map(([question, answer]) => ({ question, answer })),
      status: "open",
      createdAt: iso(spec.hoursAgo),
      seeded: true,
    };
    await putItem(item);
  }
  // score the seeded board once, so the board opens with a live match rather than a blank one
  const board = await listItems();
  const lost = board.filter((i) => i.role === "lost");
  const found = board.filter((i) => i.role === "found");
  const corpus = board.map((i) => `${i.title} ${i.description}`);
  for (const f of found) {
    for (const l of lost) {
      const score = scorePair(l, f, corpus);
      if (score.total >= MATCH_THRESHOLD) {
        await putMatch({
          id: uid("m_"),
          lostId: l.id,
          foundId: f.id,
          score,
          createdAt: new Date().toISOString(),
        });
        await putItem({ ...l, status: "matched" });
        await putItem({ ...f, status: "matched" });
      }
    }
  }
  await setMeta("seeded", "yes");
}

export interface SampleCase {
  key: string;
  label: string;
  photo: string;
  title: string;
  description: string;
  category: Item["category"];
  placeId: string;
  hoursAgo: number;
  facts: [string, string][];
}

export const SAMPLE_CASES: SampleCase[] = [
  {
    key: "wallet",
    label: "Wallet at the library",
    photo: "/samples/wallet-found.jpg",
    title: "Black leather wallet",
    description:
      "Black leather wallet, worn at the fold, notes tucked inside. Found on a chair in the library reading room.",
    category: "wallet",
    placeId: "library",
    hoursAgo: 1.5,
    facts: [
      ["What colour is the inside lining?", "dark brown leather"],
      ["What is in the front pocket right now?", "a folded five hundred rupee note"],
      ["Is there a scratch, mark or engraving anywhere? Where?", "a deep scratch on the back panel, bottom left"],
    ],
  },
  {
    key: "earbuds",
    label: "Earbuds at the sports complex",
    photo: "/samples/earbuds-found.jpg",
    title: "White earbuds case",
    description:
      "White wireless earbuds case with both buds inside, a scuff on the lid. Found on a bench near the sports complex.",
    category: "earbuds",
    placeId: "sports",
    hoursAgo: 2,
    facts: [
      ["What colour is the case?", "white"],
      ["Is there a scratch or sticker on the case?", "a scuff mark on the lid, and a tiny sticker under the hinge"],
      ["What is printed on the case, and where?", "a small serial number inside the lid"],
    ],
  },
  {
    key: "keys",
    label: "Keys at the parking",
    photo: "/samples/keys-found.jpg",
    title: "Bunch of keys, red knife",
    description:
      "Two rings of keys with a red Swiss Army knife on them. Found on the ground at the two-wheeler parking.",
    category: "keys",
    placeId: "parking",
    hoursAgo: 1,
    facts: [
      ["How many keys are on the ring?", "eight"],
      ["Is there a keychain, and what is it?", "a red Swiss Army knife"],
      ["What is written on any of the keys?", "MIX on one of the brass keys"],
    ],
  },
];
