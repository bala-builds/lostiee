# Security

## What is validated

Every API route calls `lib/api/guard.ts` before it touches the body:

- content type must be `application/json`, otherwise 415
- the body is capped at 2 MB, otherwise 413
- malformed JSON and non objects are rejected with 400
- text fields are stripped of control characters, collapsed and capped (500 characters for
  descriptions, 120 for short fields)
- lists are capped at eight entries of 120 characters
- a photo is accepted only as a base64 `png`, `jpeg`, `jpg` or `webp` data URL under 1.5 MB;
  anything else is treated as no photo
- an unknown category falls back to `other` instead of being trusted

## What never reaches the client

The model key is read from `process.env.GEMINI_API_KEY` inside `lib/ai/provider.ts`, which is
imported only by server code. Client components call `/api/*`. No key, token or credential is
committed to the repository.

## Rendering

No `dangerouslySetInnerHTML` anywhere. All user text is rendered through React, which escapes
it. `test/repo.test.ts` fails the suite if raw HTML injection or a secret shaped string ever
appears in the tree.

## Headers

`next.config.ts` sets `Content-Security-Policy`, `X-Frame-Options: DENY`,
`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
`Permissions-Policy` and `Cross-Origin-Opener-Policy: same-origin`. `X-Powered-By` is off.

## Degrading safely

If the model is unreachable or no key is configured, the app falls back to its local signals
(image fingerprints, text, place and time) rather than failing the request.

## Reporting

This is a hackathon project. Open an issue rather than emailing.
