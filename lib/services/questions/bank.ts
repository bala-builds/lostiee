import type { Category } from "@/lib/models";

/**
 * Owner-only questions. Each one asks for something a stranger holding the
 * item could not know from the outside, and none of them hints at the answer
 * the finder recorded.
 */
const BANK: Record<Category, string[]> = {
  wallet: [
    "What colour is the inside lining?",
    "What is in the front pocket right now?",
    "Is there a scratch, mark or engraving anywhere? Where?",
  ],
  phone: [
    "What is on the lock screen wallpaper?",
    "What colour is the case or back panel?",
    "Which app is on the bottom row of the home screen?",
  ],
  "id-card": [
    "Whose name is printed on the card?",
    "What are the last three characters of the ID number?",
    "What is attached to the card, if anything?",
  ],
  bag: [
    "What is in the front pocket?",
    "Is there a tag, pin or keychain on it?",
    "What colour is the inner lining?",
  ],
  bottle: [
    "What is written or stuck on it?",
    "Is the cap attached to the body or separate?",
    "Any dent or scratch, and where?",
  ],
  earbuds: [
    "What colour is the case?",
    "Is there a scratch or sticker on the case?",
    "What is printed on the case, and where?",
  ],
  keys: [
    "How many keys are on the ring?",
    "Is there a keychain, and what is it?",
    "What is written on any of the keys?",
  ],
  book: [
    "What is the title on the cover?",
    "Is your name written inside, and on which page?",
    "What is on the last page?",
  ],
  charger: [
    "How long is the cable, and what connector is on it?",
    "Is there a name or sticker on the adapter?",
    "Is the pin bent or is anything taped on it?",
  ],
  calculator: [
    "What is written on the back, and where?",
    "Is the slide cover with it?",
    "Which key is worn or missing?",
  ],
  spectacles: [
    "What is the frame colour, and is it metal or plastic?",
    "Is there a name or number on the inside of the arm?",
    "Any scratch, and on which lens?",
  ],
  other: [
    "What mark is there that would not show in a normal photo?",
    "What was inside it or attached to it?",
    "What is written on it, if anything?",
  ],
};

/** The built-in owner questions for a category. */
export function questionsFor(category: Category): string[] {
  return BANK[category] ?? BANK.other;
}

/** The questions used when a category has no bank entry. */
export const VERIFIER_QUESTIONS = 3;
/** How many answers a claim must get right. */
export const PASS_MARK = 2;
