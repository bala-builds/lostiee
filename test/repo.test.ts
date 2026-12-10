import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOTS = ["app", "components", "lib", "test"];
const CODE = /\.(ts|tsx)$/;

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (CODE.test(full)) out.push(full);
  }
  return out;
}

const files = ROOTS.flatMap((r) => walk(r));

test("the tree is not empty", () => {
  assert.ok(files.length > 30, `expected a real source tree, found ${files.length} files`);
});

test("no secret shaped string is committed", () => {
  const patterns = [
    /AIza[0-9A-Za-z_-]{20,}/,
    /\bsk-[A-Za-z0-9]{20,}/,
    /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
    /xox[baprs]-[A-Za-z0-9-]{10,}/,
  ];
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const p of patterns) {
      assert.ok(!p.test(text), `${file} looks like it contains a secret`);
    }
  }
});

test("no raw HTML injection anywhere", () => {
  // the test files name the pattern on purpose, so only app code is scanned
  for (const file of files.filter((f) => !f.startsWith("test"))) {
    assert.ok(!readFileSync(file, "utf8").includes("dangerouslySetInnerHTML"), `${file} uses raw HTML`);
  }
});

test("every image carries alt text", () => {
  for (const file of files.filter((f) => f.endsWith(".tsx"))) {
    const text = readFileSync(file, "utf8");
    const tags = text.match(/<img\b[^>]*>/g) ?? [];
    for (const tag of tags) {
      assert.ok(/\balt=/.test(tag), `${file}: <img> without alt: ${tag.slice(0, 60)}`);
    }
  }
});

test("every API route validates its body through the guard", () => {
  const routes = walk("app/api").filter((f) => f.endsWith("route.ts"));
  assert.equal(routes.length, 3);
  for (const route of routes) {
    assert.ok(readFileSync(route, "utf8").includes("readJson"), `${route} does not use the request guard`);
  }
});

test("the model key is only read on the server", () => {
  const clientFiles = files.filter((f) => f.startsWith("components") || f.endsWith(".tsx"));
  for (const file of clientFiles) {
    assert.ok(!readFileSync(file, "utf8").includes("GEMINI_API_KEY"), `${file} reaches for the key`);
  }
});
