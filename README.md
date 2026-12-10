# Trace — the lost & found detective

A campus lost & found that does the hard part: proving an item belongs to the person
claiming it before anything changes hands.

Built for the "Lost & Found Detective" brief (Campus Life · Automation · Image
Intelligence · Multi-Agent Collaboration). Web/PWA, no install, no paid services.

## The flow

1. **Two doors.** *I lost something* and *I found something*. Each report is a photo, one
   line, a category, a place on campus and a time.
2. **One match score.** Three signals are fused into a single confidence number:
   - image: perceptual hashes (aHash + dHash) plus a 5-colour palette of the photo
   - text: TF-IDF overlap over title and description, with category and colour agreement
   - space and time: haversine distance between the two places, decayed by the hours between them
   The user sees one number and a short list of evidence lines, never three sub-scores.
3. **Ownership check.** The finder answers three owner-only questions drawn from the item
   (inside lining colour, what is in the front pocket, a scratch and where). Those answers
   never appear on the case. The verifier asks the claimant the same three questions,
   grades each answer, and issues a claim code at two out of three. The claimant is never
   told which answers were right, and the verifier never repeats what the finder recorded.
4. **Handover.** Claim code plus a QR the finder scans to close the case. Both sides get
   the confirmation.
5. **Fraud log.** Every attempt is recorded against the device. Two failed claims close
   that item to that device; the desk takes over with proof of ownership.

## Demo path (about 60 seconds)

1. Home → **I found something**.
2. Under the photo, tap **Wallet at the library**. That fills a real found report.
3. **Log it found** → a 70% match with the wallet reported lost at the library.
4. **Prove it is mine** → three questions. Answer them (try one wrong) → claim code.
5. **Arrange the handover** → pick a slot → **Finder: confirm this handover** → enter the
   code → case closed.

Answering all three wrong instead shows the rejection path and the device block on the
second attempt.

## How it is put together

```
app/                 routes, one folder per screen
  page.tsx           home: two doors, open cases
  report/[role]/     the report form (lost or found)
  cases/             the board, filterable
  case/[id]/         one case
  match/[id]/        the fused score and its evidence
  verify/[matchId]/  the verification conversation
  handover/[claimId]/ claim code, QR, pickup slot
  scan/              finder confirms the handover
  trust/             claim log and the rules
components/          small shared pieces (nav, case row, score ring, photo input)
lib/
  matching/          image hashing, palette, text overlap, geo/time, fusion
  verify/            question bank and answer grading
  store/             IndexedDB access and the seed board
```

No API keys, no external model calls. Every score is computed from the two records, so the
demo behaves the same offline and cannot silently fall back to a hardcoded number.

## Limits of this build

- **Storage is the browser.** Reports, matches and claims live in IndexedDB on the device
  that created them, so this build is a single-device demo: the finder and the claimant
  share one board. Multi-device sync is the next step (Supabase, already available on the
  same account) and needs no change to the matching or verification code.
- Seeded sample photos are Wikimedia Commons files used as demo data.
- The campus places are a fixed list with real coordinates around one campus, not a live map.

## The model layer (Gemini, free tier)

Three model calls sit behind `/api/*` routes, so the key stays on the server and never reaches the
browser or the repo. Each one falls back to the local logic when `GEMINI_API_KEY` is missing.

- **Vision** (`/api/vision`) reads a posted photo: category, colour, brand, visible marks, plus a
  one-line title and description. The reading is stored on the report and becomes a fourth signal in
  the match score, alongside the perceptual hash, the words and place/time.
- **Questions** (`/api/questions`) writes the three owner-only questions for that specific item
  instead of using a fixed bank, so a claimant cannot guess them from the listing.
- **Agents** (`/api/agents`) runs the Lost agent (owner's report only), the Found agent (holds the
  private answers, describes what it is holding back without printing it) and the Verifier (decides
  what must be checked). The match page shows the three readings as they come back.

## The claim log and the watchlist

- **Claim log** (`/log`) is a first-class screen. A refused claim records the time, how many of the
  three questions matched and which ones were wrong, and the finder can see on the case that someone
  tried and was blocked. A device that fails twice on one item is closed out of it.
- **Watchlist.** A lost report with no match stays open. When a later find matches it, the owner gets
  a match notice on the home screen and the pair appears on the board.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```
