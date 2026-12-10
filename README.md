# Trace, the lost and found detective

A campus lost and found that does the part everyone skips: proving an item belongs to the
person claiming it, before anything changes hands.

**Live:** https://trace-lostfound.vercel.app/ · **Repo:** https://github.com/bala-builds/lostiee

Built by **Balamanikanta Tirunagaram** for **PromptWars x NIAT CDU**, on the _Lost & Found
Detective_ problem statement. Next.js 15 on Vercel, no install for the person using it, no paid
services. Fifty worked demo settings: https://trace-lostfound.vercel.app/v

## Architecture

```mermaid
flowchart TD
  photo["Photo + one line<br/>where and when"] --> report["app/report/[role]<br/>thin screen"]
  report --> draft["services/reporting/draft.ts<br/>buildItem, draftProblem"]
  draft --> submit["services/reporting/submit-report.ts<br/>submitReport"]
  submit --> score["services/matching/score.ts<br/>scorePair"]
  submit --> repo["repositories/board-repository.ts<br/>the board"]
  submit --> watch["services/notifications/watch.ts<br/>watchNotice"]

  photo -.-> vision["services/vision/read-photo.ts<br/>readPhoto"]
  vision -.-> provider["ai/provider.ts<br/>injected provider"]
  provider -.-> gemini["ai/gemini.ts"]

  submit --> agents["agents/orchestrator.ts<br/>runAgents"]
  agents --> lostAgent["agents/lost-agent.ts"]
  agents --> foundAgent["agents/found-agent.ts"]
  agents --> verifierAgent["agents/verifier-agent.ts"]

  submit --> verify["app/verify/[matchId]"]
  verify --> claim["services/verification/claim.ts<br/>gradeClaim"]
  claim --> code["Claim code<br/>TRC-XXXX"]
```

## The agents, in order

Three agents work one case. Each has its own brief, its own rules and its own file, and the
orchestrator joins them into a single model call.

1. **Lost Agent.** Reads only what the owner published. It never sees the finder's private
   answers, so it cannot leak them. `lib/agents/lost-agent.ts` (`lostBrief`).
2. **Found Agent.** Reads what the finder recorded, including the details the owner never
   published, and is told how many answers are being held back, never what they are.
   `lib/agents/found-agent.ts` (`foundBrief`).
3. **Verifier Agent.** Compares the two, is handed the fused score with its evidence lines, and
   says what must be checked before handover. `lib/agents/verifier-agent.ts` (`verifierBrief`).
4. **Orchestrator.** Builds the three briefs, calls the injected provider once, cleans the
   answer (caps every list and string), and refuses a half-answer rather than showing one.
   `lib/agents/orchestrator.ts` (`runAgents`).

The model is a parameter, never an import: every service takes an `AiProvider`
(`lib/ai/contract.ts`) and defaults to the configured one (`lib/ai/provider.ts`), which is
Gemini (`lib/ai/gemini.ts`). With no key the agents stand down and the screen falls back to its
own copy.

## The data path, photo to claim code

1. A photo and one line are entered on `app/report/[role]/page.tsx`, which collects input and
   nothing else.
2. `lib/services/reporting/draft.ts` turns the form into a report (`buildItem`) after
   `draftProblem` has refused an incomplete one.
3. `lib/services/matching/image.ts` fingerprints the photo with no model: two perceptual hashes,
   a five-colour palette, aspect and brightness.
4. `lib/services/vision/read-photo.ts` optionally reads the photo, so the reading becomes a
   fourth signal rather than a separate feature.
5. `lib/services/reporting/submit-report.ts` stores the report, scores it against the other side
   of the board, and records the match and any watchlist notices.
6. `app/verify/[matchId]/page.tsx` asks the finder's three questions; the answers are graded by
   `lib/services/verification/claim.ts`, and two of three issues a claim code.

## The score, written out

One number, always, so the reader cannot cherry-pick the flattering sub-score.

```
image      = imageSimilarity(aHash, dHash, palette)
text       = min(1, 0.75 · descriptionOverlap + 0.55 · sameCategory + 0.18 · sameColour)
spacetime  = 0.58 · distanceScore(metres) + 0.42 · timeScore(hours)
vision     = attribute overlap, only when both reports were read by the model

with a vision reading:   total = 0.26·image + 0.24·text + 0.32·spacetime + 0.18·vision
without one:             total = 0.32·image + 0.30·text + 0.38·spacetime

penalties:  different category → ×0.55      found long before the loss → ×0.7
threshold:  0.62 is a match                 weights live in lib/services/matching/score.ts
```

Every score carries the evidence lines that produced it, so the number is auditable on screen.

## The statement, requirement by requirement

| The statement asks for                        | File                                           | Function                              | What it does                                                                                      |
| --------------------------------------------- | ---------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------- |
| "analyse images"                              | `lib/services/vision/read-photo.ts`            | `readPhoto`                           | Reads a photo with the model: category, colour, brand, marks, a title and a description.          |
| "analyse images"                              | `lib/services/matching/image.ts`               | `computeSignature`, `imageSimilarity` | Fingerprints a photo without any model: aHash, dHash, palette, aspect, brightness.                |
| "descriptions"                                | `lib/services/matching/text.ts`                | `textSimilarity`, `sharedTokens`      | Overlaps two descriptions over a TF-IDF corpus and names the shared words.                        |
| "timestamps"                                  | `lib/services/matching/geo.ts`                 | `timeScore`, `humanGap`               | Decays the time between two reports, and says it as a person would.                               |
| "locations"                                   | `lib/services/matching/geo.ts`                 | `haversine`, `distanceScore`          | Real distance in metres between campus places, decayed into a weight.                             |
| "match lost and found items"                  | `lib/services/matching/score.ts`               | `scorePair`, `rankMatches`            | Fuses the signals into one score and ranks the other side of the board.                           |
| "verify ownership through relevant questions" | `lib/services/questions/bank.ts`               | `questionsFor`                        | Three owner-only questions per category, none of which leaks a recorded answer.                   |
| "verify ownership through relevant questions" | `lib/services/questions/generate-questions.ts` | `makeQuestions`                       | Writes three tailored questions from the photo, falling back to the bank.                         |
| "verify ownership through relevant questions" | `lib/services/verification/grade.ts`           | `answerSimilarity`, `normalise`       | Grades an answer by similarity, not by exact string.                                              |
| "verify ownership through relevant questions" | `lib/services/verification/claim.ts`           | `gradeClaim`, `makeClaimCode`         | Two of three passes and issues a claim code; the claimant is never told which answers were right. |
| "notify users about possible matches"         | `lib/services/notifications/watch.ts`          | `watchNotice`                         | Builds the unread notice a find raises for every owner it matches.                                |
| "notify users about possible matches"         | `lib/services/reporting/submit-report.ts`      | `submitReport`                        | Wakes every open report a find matches, not only the best one.                                    |
| "before anything changes hands"               | `lib/services/verification/claim.ts`           | `gradeClaim`                          | A claim code is the only thing that moves an item to claimed.                                     |
| "refusal is visible, not silent"              | `lib/repositories/board-repository.ts`         | `putAttempt`, `listAttempts`          | Every failed attempt is logged against the device; two failures close the case to it.             |

## Security

- **One door for requests.** Every route validates its body through `lib/api/handler.ts`
  (`withJson`) and `lib/api/guard.ts`: JSON only, a 2 MB cap, text cleaned and capped, photos
  restricted to base64 images of a known type. A route stays under twenty lines.
- **Headers on every path.** `next.config.ts` sets CSP (`object-src 'none'`,
  `frame-ancestors 'none'`), `X-Content-Type-Options`, `X-Frame-Options: DENY`,
  `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, and drops
  `X-Powered-By`.
- **No raw HTML.** Nothing in the tree uses `dangerouslySetInnerHTML`.
- **Patched dependencies.** Next.js 15.5.9 and React 19.2.1, past CVE-2025-66478
  (React2Shell); `npm audit` is clean.
- **The key stays server side.** Only `lib/ai/gemini.ts` reads `GEMINI_API_KEY`, and no client
  file references it. The browser talks to the app's own routes.
- **Private answers stay private.** The finder's answers never appear on a case, the claimant is
  never told which answers were right, and the Lost Agent is never briefed with them.
- **Structural tests.** `test/validation-security.test.ts` fails the build on a secret-shaped
  string, raw HTML, an unguarded route, or the key appearing in a client file.

## Accessibility

- Every image carries alt text; `test/pages-accessibility.test.ts` enforces it.
- The verification conversation is a live region (`role="log"`, `aria-live="polite"`), so a
  screen reader hears each question as it arrives.
- Icon-only controls are named (`aria-label="Send"`), focus is visible with `:focus-visible` and
  never removed without a replacement, and every screen has one first-level heading.
- Mobile first: one column, 44px targets, no hover-only affordance.

## Efficiency

- **Shared first load ~102 kB** of JS: the board, the report form and the verify flow are the
  only client components; the demo pages are statically generated.
- **No model on the critical path.** Matching is local arithmetic; the vision call is optional
  and its result is stored with the report, so it is never paid for twice.
- **One model call for three agents**, not three.
- **Static demos.** Fifty settings render from data through `lib/variants/registry.ts`; no
  per-page bundles.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
npm test           # 81 tests
```

Or with Docker:

```bash
docker build -t trace .
docker run -p 3000:3000 trace
```

Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY` to turn on photo reading and written
questions. With no key the app still works; the vision signal is simply absent.

## Test it

`npm test` runs the Node test runner through `tsx` over `test/*.test.ts`. **81 tests pass.**

| File                                 | Covers                                                                                                                                                                  |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `test/validation-security.test.ts`   | the request guard, the 2 MB cap, base64 photo rules, no secret-shaped strings, no raw HTML, every route guarded and thin, the key never in a client file                |
| `test/pages-accessibility.test.ts`   | alt text on every image, the live region on the verification log, named icon controls, visible focus, a heading on every screen, language and viewport                  |
| `test/state-machine.test.ts`         | the whole chain: report, computed match, three questions, two right answers, claim code, rejection, the question bank                                                   |
| `test/repositories-services.test.ts` | the report service against an in-memory store: match above threshold, no match below it, every notice a find raises, draft validation and item building, seed integrity |
| `test/matching.test.ts`              | tokenising, similarity, haversine, distance and time decay, colour naming, image similarity, the fused score, penalties, the vision signal, ranking, recovery priority  |
| `test/agents.test.ts`                | the three agents with a stub provider: cleaned trace, capped lists, refusal of a half-answer, no key, what each agent is allowed to see, request parsing                |
| `test/api.test.ts`                   | the three route handlers called directly: wrong content type, missing or invalid photo, malformed JSON, unknown category, missing reports                               |
| `test/models-config.test.ts`         | the fifty demo settings, the category list, campus places, the manifest and its icons, the security headers, the variant registry                                       |

## Layout

```
app/            routes; each one parses, calls a service and returns
components/     presentation only
hooks/          the photo reader's in-flight state
lib/agents/     lost, found, verifier, orchestrator
lib/services/   matching, verification, questions, notifications, recovery, reporting, vision
lib/repositories/  the board and its seed
lib/models/     small purpose-built types
lib/ai/         the provider contract and the Gemini implementation
lib/variants/   the fifty demo settings and their registry
test/           one file per concern
docs/           architecture notes
```

MIT licensed. See `SECURITY.md` for how to report a problem.
