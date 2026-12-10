# Architecture

Trace is one Next.js app with the logic kept out of the screens. The rule everywhere is the
same: a route or a page collects input and draws output; a service decides.

## Layers

| Layer        | Folder                           | Owns                                                                          | Never does                                       |
| ------------ | -------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------ |
| Routes       | `app/api/*/route.ts`             | reading the body, calling one service, returning JSON                         | validation rules, business rules, error handling |
| Screens      | `app/**/page.tsx`, `components/` | layout, local form state, navigation                                          | scoring, persistence, grading                    |
| Services     | `lib/services/**`                | matching, verification, questions, notifications, recovery, reporting, vision | touching `localStorage`, importing React         |
| Agents       | `lib/agents/**`                  | the three briefs and one model call                                           | reading storage, deciding a match                |
| Repositories | `lib/repositories/`              | the board: reads, writes, seed                                                | scoring, prompts                                 |
| Models       | `lib/models/`                    | small purpose-built types                                                     | behaviour                                        |
| Provider     | `lib/ai/`                        | the `AiProvider` contract and the Gemini implementation                       | leaking the key to the browser                   |

## Why the seams are where they are

- **Dependency inversion.** Services take an `AiProvider` parameter and default to
  `getAiProvider()`. `test/agents.test.ts` substitutes a stub and runs the whole agent path with
  no key and no network.
- **Interface segregation.** `ReportStore` is five methods, not the whole board, because the
  report path only reads reports and writes matches and notices.
- **Open/closed.** The fifty demo settings are data in `lib/variants/lost.ts` and
  `lib/variants/disaster.ts`, resolved through `lib/variants/registry.ts`. Adding a family means
  one registry entry, not a new branch in three pages.
- **Single responsibility.** `draftProblem` refuses, `buildItem` builds, `submitReport` scores
  and persists, `watchNotice` builds a notice. The screen calls them in that order.

## Request flow

```
POST /api/questions
  route (6 lines) → withJson → questionsRequest (clean, cap, category fallback)
                 → makeQuestions(item, photo, provider) → provider → cleaned questions
```

`withJson` is the only place a route turns a refusal into a status: a service throws
`BadRequest`, the wrapper maps it to 400, anything else to 500. That is why the route files stay
under twenty lines and carry no `try`/`catch` of their own.

## Report flow

```
form → draftProblem (refuse) → buildItem (pure) → submitReport(item, deps)
     → store.listItems → scorePair each opposite report → rank
     → best ≥ 0.62 → putMatch, mark both matched, watchNotice for a find
     → otherwise → the report stays open and watched
```

`submitReport` takes its store, scorer, id source and clock as `ReportDeps`, so
`test/repositories-services.test.ts` drives the real rules against an in-memory store.

## The claim path

```
verify page → gradeAnswer per question → gradeClaim (two of three)
            → claim code TRC-XXXX → putClaim, putAttempt
            → passed: item claimed · failed: attempt logged against the device
```

Two failures close the case to that device; the desk takes over with proof of ownership. The
claimant is never told which answers were right, and the finder's answers are never rendered.

## Data

The board lives in `localStorage` behind `lib/repositories/board-repository.ts`, so the demo
needs no database and no account. Every read and write goes through that one file, which is what
would be replaced by a real database: nothing else in the app knows where the data lives.
