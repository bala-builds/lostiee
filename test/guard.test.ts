import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanText, cleanList, isPhoto, readJson, MAX_BODY_BYTES } from "@/lib/api/guard";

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
