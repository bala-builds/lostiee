import { test } from "node:test";
import assert from "node:assert/strict";
import { POST as vision } from "@/app/api/vision/route";
import { POST as questions } from "@/app/api/questions/route";
import { POST as agents } from "@/app/api/agents/route";

function post(url: string, body: unknown, type = "application/json") {
  return new Request(`http://localhost${url}`, {
    method: "POST",
    headers: { "content-type": type },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

test("the vision route refuses a body that is not JSON", async () => {
  const res = await vision(post("/api/vision", "photo=x", "text/plain"));
  assert.equal(res.status, 415);
  const json = await res.json();
  assert.equal(json.reason, "expected-json");
});

test("the vision route refuses a request with no usable photo", async () => {
  const res = await vision(post("/api/vision", { hint: "wallet" }));
  assert.equal(res.status, 400);
  assert.equal((await res.json()).reason, "no-photo");
});

test("the vision route refuses a photo that is not a base64 image", async () => {
  const res = await vision(post("/api/vision", { photo: "https://example.com/cat.png" }));
  assert.equal(res.status, 400);
  assert.equal((await res.json()).reason, "no-photo");
});

test("the questions route sanitises an unknown category instead of trusting it", async () => {
  const res = await questions(post("/api/questions", { category: "spaceship", title: "x".repeat(900) }));
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.ok(Array.isArray(json.questions));
  assert.equal(json.questions.length, 3);
});

test("the questions route answers 400 for malformed JSON", async () => {
  const res = await questions(post("/api/questions", "{nope"));
  assert.equal(res.status, 400);
  assert.equal((await res.json()).reason, "bad-json");
});

test("the agents route requires both reports", async () => {
  const res = await agents(post("/api/agents", { lost: { title: "wallet" } }));
  assert.equal(res.status, 400);
  assert.equal((await res.json()).reason, "missing-reports");
});
