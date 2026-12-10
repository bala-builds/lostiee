import type { Item } from "@/lib/models";
import { computeSignature } from "@/lib/services/matching/image";
import { placeById } from "@/lib/places";
import {
  getMeta,
  listItems,
  listMatches,
  putItem,
  putMatch,
  setMeta,
  deleteItem,
  deleteMatch,
} from "@/lib/repositories/board-repository";
import { scorePair, MATCH_THRESHOLD } from "@/lib/services/matching/score";
import { uid } from "@/lib/format";

const HOUR = 36e5;
const now = () => Date.now();
const SEED_VERSION = "niat-2";

function iso(hoursAgo: number) {
  return new Date(now() - hoursAgo * HOUR).toISOString();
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

/**
 * The demo board. Names, places and the things students actually lose at NIAT:
 * an ID card in a lanyard, earbuds, a bottle, keys, an umbrella in monsoon.
 */
const SPECS: SeedSpec[] = [
  {
    ref: "LF-0101",
    role: "lost",
    title: "Black leather wallet, NIAT ID inside",
    description:
      "Black leather wallet, worn at the fold, my NIAT ID and two cards inside. Last used at a table in the Central Library reading room.",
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
    title: "boAt earbuds case, white",
    description:
      "White boAt earbuds case, both buds inside, small scuff on the lid. Left on a bench after badminton at the Sports Complex.",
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
    title: "Blue folding umbrella",
    description:
      "Folding umbrella with a blue and red raindrop print, black handle, wrist strap still on. Left on a cafeteria table when the rain started.",
    category: "other",
    placeId: "cafeteria",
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
      "Around eight keys on two rings with a red Swiss Army knife attached. Bike key has a black head. Lost between the parking and the gate.",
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
    role: "lost",
    title: "Milton bottle, red cap",
    description:
      "Steel Milton water bottle, red cap, a dent on the base from last week. Left on a table at the back of the cafeteria.",
    category: "bottle",
    placeId: "cafeteria",
    hoursAgo: 26,
    photo: "/samples/bottle-lost.jpg",
    contactName: "Harsha Vardhan",
    contactHandle: "+91 90000 55447",
    facts: [],
  },
  {
    ref: "LF-0106",
    role: "found",
    title: "Folding umbrella, blue raindrop print",
    description:
      "Found a folding umbrella with a blue and red raindrop pattern on the cafeteria steps. Black handle, strap still attached.",
    category: "other",
    placeId: "cafeteria",
    hoursAgo: 6,
    photo: "/samples/umbrella-found.jpg",
    contactName: "Kiran Kumar",
    contactHandle: "+91 90000 66778",
    facts: [
      ["What colour is the inside lining?", "dark blue with thin white stripes"],
      [
        "What is tucked into the strap loop?",
        "nothing, but there is a small fabric loop inside near the tip",
      ],
      ["Is there a tear, mark or name anywhere? Where?", "a small tear on the sleeve near the handle end"],
    ],
  },
];

/** Put the sample board in place once, so a first visit is not an empty screen. */
export async function seedIfEmpty(): Promise<void> {
  const version = await getMeta("seedVersion");
  const existing = await listItems();

  if (version === SEED_VERSION && existing.length > 0) return;

  // A newer demo board: drop the previously seeded cases (never the user's own)
  // and rebuild, so an already-open phone picks up the new campus texture.
  if (existing.length > 0) {
    const seededIds = new Set(existing.filter((i) => i.seeded).map((i) => i.id));
    if (seededIds.size) {
      for (const m of await listMatches()) {
        if (seededIds.has(m.lostId) || seededIds.has(m.foundId)) await deleteMatch(m.id);
      }
      for (const id of seededIds) await deleteItem(id);
    }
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
      signature: await computeSignature(spec.photo),
      contactName: spec.contactName,
      contactHandle: spec.contactHandle,
      privateFacts: spec.facts.map(([question, answer]) => ({ question, answer })),
      status: "open",
      createdAt: iso(spec.hoursAgo),
      seeded: true,
    };
    await putItem(item);
  }

  // Score the seeded board once, so it opens with a live match rather than a blank one.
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
  await setMeta("seedVersion", SEED_VERSION);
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

/** The sample reports the report screen can load in one tap. */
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
      [
        "Is there a scratch, mark or engraving anywhere? Where?",
        "a deep scratch on the back panel, bottom left",
      ],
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
      [
        "Is there a scratch or sticker on the case?",
        "a scuff mark on the lid, and a tiny sticker under the hinge",
      ],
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
  {
    key: "bottle",
    label: "Bottle in the cafeteria",
    photo: "/samples/bottle-found.jpg",
    title: "Steel water bottle, red cap",
    description:
      "Steel Milton bottle with a red cap, a dent near the base. Found on a table at the back of the cafeteria after lunch.",
    category: "bottle",
    placeId: "cafeteria",
    hoursAgo: 3,
    facts: [
      ["What is written or stuck on it?", "a name written in marker on the base"],
      ["Is the cap attached to the body or separate?", "separate, with a small carry loop"],
      ["Any dent or scratch, and where?", "a dent on the lower left of the body"],
    ],
  },
];
