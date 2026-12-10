# Trace, the lost and found detective

A campus lost and found that does the part everyone skips: proving an item belongs to the
person claiming it, before anything changes hands.

Built by **Balamanikanta Tirunagaram** for **PromptWars x NIAT CDU**, on the
**Lost & Found Detective** problem statement (Campus Life, Automation, Image Intelligence,
Multi-Agent Collaboration). Next.js 15 on Vercel, no install for the person using it, no paid
services.

- Live: https://trace-lostfound.vercel.app/
- Fifty extra worked examples: https://trace-lostfound.vercel.app/v

## How it works

1. **Two doors.** *I lost something* and *I found something*. A report is a photo, a line of
   description, a category, a place on campus and a time.
2. **One match score.** Three signals are fused into a single number: image fingerprints
   (aHash and dHash plus a five colour palette), text overlap with category and colour
   agreement, and distance and time between the two reports. When a photo has been read by
   the vision model, its reading becomes a fourth signal. The reader sees one number and a
   short list of evidence lines, never three sub-scores to cherry-pick.
3. **Ownership check.** The finder records three answers a stranger could not know. The
   claimant is asked the same three, the answers are graded, and two out of three issues a
   claim code. The claimant is never told which answers were right, and the finder's answers
   are never shown on the case.
4. **Handover.** Claim code plus a QR the finder scans to close the case.
5. **Refusal log.** Every failed attempt is recorded against the device and shown to the
   finder, so a blocked claim is visible instead of silent. Two failures close the case to
   that device and the desk takes over with proof of ownership.
6. **Watchlist.** A lost report with no match today stays open. When a later found post
   matches it, the owner gets a notice.

## Try it in sixty seconds

1. Open the board and pick a found item.
2. Tap *Prove it is mine* and answer the three questions from memory.
3. Get two right and a claim code is issued; get one wrong and the attempt shows up on the
   finder's claim log instead, which is the point of the product.
4. Open *Claims* to see refusals as the finder sees them.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

Optional: set `GEMINI_API_KEY` in the environment to turn on photo reading and generated
questions. With no key the app still works, the vision signal is simply absent.

## Test it

```bash
npm test           # 58 tests, all passing
npm run typecheck  # tsc --noEmit, clean
```

`npm test` runs the Node test runner through `tsx` over `test/*.test.ts`. **58 tests pass.**

| File | Covers |
| --- | --- |
| `test/scoring.test.ts` | tokenising, text similarity, haversine distance, distance and time decay, colour naming, image similarity, the fused score, category and time penalties, the vision signal, ranking |
| `test/priority.test.ts` | the response priority used by the disaster variants: weights, clamping, crowd factor, waiting cap, reasons |
| `test/questions.test.ts` | every category asks exactly three distinct owner questions, none of them leaks a recorded answer |
| `test/grade.test.ts` | answer normalisation, exact and near matches, containment, empty answers |
| `test/guard.test.ts` | the request guard: JSON only, byte cap, text cleaning, photo data URL rules |
| `test/flow.test.ts` | the whole chain: report, computed match, three questions, two right answers, claim code, and the rejection path |
| `test/api.test.ts` | the three route handlers called directly: wrong content type, missing or invalid photo, malformed JSON, unknown category, missing reports |
| `test/variants.test.ts` | the fifty demo configurations: unique slugs and titles, three or more places, resources and seeded records each, in-range indices, no placeholder text |
| `test/repo.test.ts` | structural guards: no secret shaped strings, no raw HTML injection, alt text on every image, every API route goes through the guard, the model key never appears in a client file |

## The challenge statement, line by line

| The statement asks for | Where it lives |
| --- | --- |
| "analyse images" | `lib/ai/vision.ts` reads a photo with Gemini and returns category, colour, brand and marks. `lib/matching/image.ts` computes aHash and dHash fingerprints and a colour palette with no model at all. |
| "descriptions, timestamps and locations" | `lib/matching/text.ts` (description overlap with TF-IDF), `lib/matching/geo.ts` (haversine distance and time decay), fused in `lib/matching/score.ts`. |
| "verify ownership through relevant questions" | `lib/verify/questions.ts` (the per-category question bank), `lib/verify/grade.ts` (answer similarity), `lib/verify/claim.ts` (the pass rule and claim code), shown by `app/verify/[matchId]/page.tsx`. |
| "notify users about possible matches" | The watchlist in `lib/store/db.ts` and `lib/store/seed.ts`, surfaced on the board. A lost report with no match stays open and raises a notice when a later found post matches it. |
| "a coordinated agentic workflow" | `lib/ai/agents.ts` runs the three roles (finder, claimant, verifier) over the same evidence and returns what each concluded. `components/AgentTrace.tsx` shows those readings on the match screen. |
| Campus setting | `lib/places.ts` holds the real campus places, with coordinates, used by both matching and the report form. |

## Security

See [SECURITY.md](SECURITY.md) for the full list. In short:

- **No secrets in the tree.** The Gemini key is read from `process.env.GEMINI_API_KEY` on the
  server only (`lib/ai/provider.ts`). No key, token or credential is committed, and none is
  exposed to the browser: the client calls `/api/*`, never the model.
- **Every request is validated before it is used.** `lib/api/guard.ts` requires
  `application/json`, caps the body at 2 MB, rejects malformed JSON and non objects, strips
  control characters, caps text at 500 characters, and accepts a photo only as a base64
  `png`, `jpeg` or `webp` data URL under 1.5 MB. All three route handlers call it first and
  answer 400, 413 or 415 rather than guessing.
- **No raw HTML.** There is no `dangerouslySetInnerHTML` anywhere in the app; React escapes
  everything rendered from user input.
- **Headers.** `next.config.ts` sets `Content-Security-Policy` (no third party scripts, no
  framing, `connect-src` limited to self plus the model host), `X-Frame-Options: DENY`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` and
  `Cross-Origin-Opener-Policy`. The `X-Powered-By` header is off.
- **Blast radius.** If the model is unreachable or the key is missing, the app degrades to
  the local signals instead of failing.

## Accessibility

- Every input is inside a `<label>` or has an accessible name; the verification composer's
  send button carries `aria-label="Send"`.
- State changes are announced: notices use `role="status"` with `aria-live="polite"`, a
  blocked claim uses `role="alert"`, and the verification conversation is a `role="log"`
  live region, so a screen reader announces each question as it arrives.
- Tabs and toggles expose `aria-pressed`; the claim sheet is a `role="dialog"` with
  `aria-modal` and a label naming the item.
- Photos carry descriptive `alt` text ("Photo attached to the found report: black leather
  wallet"); purely decorative marks are `aria-hidden`.
- `:focus-visible` rings are defined once for the whole app, and every control is reachable
  by keyboard, including the claim sheet.
- `prefers-reduced-motion: reduce` removes transitions and the typing animation.

## Efficiency

- All static screens are pre-rendered: `/`, `/cases`, `/log`, `/trust`, `/scan` and all fifty
  `/v/[slug]` demos are static HTML. Only the detail routes (`/case/[id]`, `/match/[id]`,
  `/report/[role]`, `/verify/[matchId]`, `/handover/[claimId]`) and the three API routes run
  on the server, because they read the local database or the model.
- Shared first load JS is about 105 kB; the heaviest route is the handover screen at 120 kB,
  which carries the QR renderer.
- Client components are limited to the screens that need interaction. Scoring, priority,
  question selection and claim grading are plain modules, importable and testable without a
  browser.

## Layout

```
app/            routes: home, cases, report, match, verify, handover, log, trust, api, v
components/     the pieces those routes use
lib/
  matching/     text, image, geo, colour, the fused score
  verify/       questions, grading, claim rule
  ai/           provider, vision, questions, agents
  api/          request guard
  store/        local database and seed
  variants/     the fifty demo configurations
test/           58 tests
```
