import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanText, cleanList, isPhoto, readJson, MAX_BODY_BYTES } from "@/lib/api/guard";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

function req(body: string, type = "application/json", extra: Record<string, string> = {}) {
  return new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "content-type": type, ...extra },
    body,
  });
}

test("cleanText trims, collapses whitespace and caps length", () => {
  assert.equal(cleanText("  black   wallet \n"), "black wallet");
  assert.equal(cleanText("x".repeat(900)).length, 500);
  assert.equal(cleanText(42), "");
  assert.equal(cleanText("a\u0000b"), "a b");
});

test("cleanList keeps strings, drops blanks and caps the count", () => {
  assert.deepEqual(cleanList([" scratch ", "", 5, "dent"]), ["scratch", "dent"]);
  assert.equal(cleanList(Array.from({ length: 20 }, (_, i) => `m${i}`)).length, 8);
  assert.deepEqual(cleanList("not an array"), []);
});

test("isPhoto accepts only base64 images of a known type", () => {
  assert.ok(isPhoto("data:image/png;base64,AAAA"));
  assert.ok(isPhoto("data:image/jpeg;base64,AAAA"));
  assert.ok(!isPhoto("data:text/html;base64,AAAA"));
  assert.ok(!isPhoto("https://example.com/x.png"));
  assert.ok(!isPhoto(undefined));
});

test("readJson rejects a body that is not JSON", async () => {
  const r = await readJson(req("photo=x", "application/x-www-form-urlencoded"));
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.status, 415);
});

test("readJson rejects malformed JSON and non-objects", async () => {
  const bad = await readJson(req("{nope"));
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.equal(bad.reason, "bad-json");
  const arr = await readJson(req("[1,2,3]"));
  assert.equal(arr.ok, false);
  if (!arr.ok) assert.equal(arr.reason, "expected-object");
});

test("readJson rejects an oversized body", async () => {
  const r = await readJson(req(JSON.stringify({ x: "a".repeat(MAX_BODY_BYTES + 10) })));
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.status, 413);
});

test("readJson returns the parsed object for a valid request", async () => {
  const r = await readJson(req(JSON.stringify({ title: "wallet" })));
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.data.title, "wallet");
});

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

test("every API route validates its body through the guard", () => {
  const routes = walk("app/api").filter((f) => f.endsWith("route.ts"));
  assert.equal(routes.length, 5);
  for (const route of routes) {
    const src = readFileSync(route, "utf8");
    assert.ok(
      src.includes("withJson") || src.includes("readJson"),
      `${route} does not use the request guard`
    );
  }
});

test("the guard wrapper is the only place a route answers with an error status", () => {
  const wrapper = readFileSync("lib/api/handler.ts", "utf8");
  assert.match(wrapper, /BadRequest/);
  assert.match(wrapper, /status: 500/);
  for (const route of walk("app/api").filter((f) => f.endsWith("route.ts"))) {
    const src = readFileSync(route, "utf8");
    assert.ok(src.split("\n").length <= 20, `${route} is doing more than parse, call and return`);
    assert.ok(!src.includes("catch ("), `${route} carries its own error handling`);
  }
});

test("the model key is only read on the server", () => {
  const clientFiles = files.filter((f) => f.startsWith("components") || f.endsWith(".tsx"));
  for (const file of clientFiles) {
    assert.ok(!readFileSync(file, "utf8").includes("GEMINI_API_KEY"), `${file} reaches for the key`);
  }
});
