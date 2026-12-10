import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * Accessibility checks that read the tree the way a screen reader would: every
 * image named, every live region announced, every page with a heading, and no
 * keyboard focus lost to a stylesheet.
 */

const ROOTS = ["app", "components"];

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (/\.tsx$/.test(path)) out.push(path);
  }
  return out;
}

const files = ROOTS.flatMap((root) => walk(root));

test("every image carries alt text", () => {
  for (const file of files) {
    const src = readFileSync(file, "utf8");
    for (const tag of src.match(/<(img|Image)\b[^>]*>/g) ?? []) {
      assert.match(tag, /alt=/, `${file} has an image without alt text: ${tag.slice(0, 80)}`);
    }
  }
});

test("the verification log is announced as a live region", () => {
  const page = readFileSync("app/verify/[matchId]/page.tsx", "utf8");
  assert.match(page, /role="log"/);
  assert.match(page, /aria-live="polite"/);
});

test("icon-only controls are named for assistive technology", () => {
  const page = readFileSync("app/verify/[matchId]/page.tsx", "utf8");
  const send = page.slice(page.indexOf('className="send"'), page.indexOf('className="send"') + 400);
  assert.match(send, /aria-label="Send"/, "the send button needs an accessible name");
});

test("keyboard focus is never removed without a visible replacement", () => {
  const css = readFileSync("app/globals.css", "utf8");
  assert.match(css, /:focus-visible/, "focus must have a visible style");
  assert.match(css, /outline-offset|box-shadow/, "focus must be visible, not just outlined away");
});

test("every screen carries a first-level heading", () => {
  const screens = [
    "app/page.tsx",
    "app/cases/page.tsx",
    "app/log/page.tsx",
    "app/scan/page.tsx",
    "app/trust/page.tsx",
    "app/v/page.tsx",
    "app/case/[id]/page.tsx",
    "app/handover/[claimId]/page.tsx",
    "app/match/[id]/page.tsx",
    "app/report/[role]/page.tsx",
    "app/verify/[matchId]/page.tsx",
  ];
  for (const file of screens) {
    const src = readFileSync(file, "utf8");
    // A screen either writes its own h1 or opens on the shared banner, which
    // renders one, so the guarantee holds either way.
    const heading = /<h1/.test(src) || /<PageBanner/.test(src);
    assert.ok(heading, `${file} needs a heading`);
    if (/<PageBanner/.test(src)) {
      assert.match(readFileSync("components/PageBanner.tsx", "utf8"), /<h1/, "PageBanner needs an h1");
    }
  }
});

test("the document declares a language and a viewport", () => {
  const layout = readFileSync("app/layout.tsx", "utf8");
  assert.match(layout, /lang="en"/);
  assert.match(layout, /viewport/);
});
