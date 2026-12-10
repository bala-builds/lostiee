import { test } from "node:test";
import assert from "node:assert/strict";
import { scorePair, rankMatches, MATCH_THRESHOLD } from "@/lib/services/matching/score";
import { textSimilarity, tokenize, sharedTokens } from "@/lib/services/matching/text";
import { haversine, distanceScore, timeScore, humanDistance, humanGap } from "@/lib/services/matching/geo";
import { colorName, colorDistance } from "@/lib/services/matching/colors";
import { imageSimilarity } from "@/lib/services/matching/image";
import { makeItem, signature } from "@/test/helpers";
import { priorityScore, peopleFactor, WEIGHTS } from "@/lib/services/recovery/priority";

test("tokenize drops stop words and short tokens", () => {
  const t = tokenize("A black leather wallet with the ID card inside");
  assert.ok(t.includes("black"));
  assert.ok(t.includes("leather"));
  assert.ok(!t.includes("the"));
  assert.ok(!t.includes("a"));
});

test("textSimilarity is 1 for identical text and 0 for unrelated text", () => {
  assert.equal(textSimilarity("black leather wallet", "black leather wallet"), 1);
  assert.equal(textSimilarity("black leather wallet", "blue plastic bottle"), 0);
});

test("sharedTokens reports the overlapping words", () => {
  const shared = sharedTokens("black leather wallet", "black leather jacket on a chair");
  assert.deepEqual(shared.sort(), ["black", "leather"]);
});

test("haversine gives 0 for the same point and a real distance across campus", () => {
  assert.equal(haversine({ lat: 17.385, lng: 78.4867 }, { lat: 17.385, lng: 78.4867 }), 0);
  const m = haversine({ lat: 17.385, lng: 78.4867 }, { lat: 17.395, lng: 78.4867 });
  assert.ok(m > 1000 && m < 1300, `expected about 1.1km, got ${m}`);
});

test("distanceScore and timeScore decay as distance and time grow", () => {
  assert.ok(distanceScore(0) > distanceScore(500));
  assert.ok(distanceScore(500) > distanceScore(5000));
  assert.ok(timeScore(0) > timeScore(6));
  assert.ok(timeScore(6) > timeScore(72));
});

test("humanDistance and humanGap read as sentences", () => {
  assert.match(humanDistance(120), /m apart/);
  assert.match(humanDistance(1500), /km apart/);
  assert.match(humanGap(3), /3 h/);
  assert.match(humanGap(30), /1 d/);
});

test("colorName buckets the palette and colorDistance is zero for the same colour", () => {
  assert.equal(colorName(10, 10, 10), "black");
  assert.equal(colorName(250, 250, 250), "white");
  assert.equal(colorDistance({ r: 10, g: 10, b: 10 }, { r: 10, g: 10, b: 10 }), 0);
});

test("imageSimilarity is 1 for identical signatures and lower for different hashes", () => {
  const a = signature();
  assert.equal(imageSimilarity(a, a), 1);
  const b = signature({ r: 250, g: 250, b: 250 }, "0000111100001111");
  assert.ok(imageSimilarity(a, b) < 0.9);
});

test("scorePair scores the same item above the threshold and an unrelated one below", () => {
  const lost = makeItem({ id: "l1", role: "lost" });
  const foundSame = makeItem({
    id: "f1",
    role: "found",
    occurredAt: "2026-12-10T13:00:00.000Z",
  });
  const foundOther = makeItem({
    id: "f2",
    role: "found",
    title: "Blue plastic water bottle",
    description: "Steel bottle with a dented base",
    category: "bottle",
    placeId: "hostel",
    placeLabel: "Hostel Block B",
    lat: 17.42,
    lng: 78.52,
    occurredAt: "2026-12-10T13:00:00.000Z",
    signature: signature({ r: 30, g: 90, b: 220 }, "0000000011111111"),
  });

  const same = scorePair(lost, foundSame, []);
  const other = scorePair(lost, foundOther, []);

  assert.ok(same.total >= MATCH_THRESHOLD, `same item should match, got ${same.total}`);
  assert.ok(other.total < MATCH_THRESHOLD, `unrelated item should not match, got ${other.total}`);
  assert.ok(same.total > other.total);
  assert.ok(same.evidence.length >= 2);
  assert.ok(same.evidence.some((e) => e.includes("wallet")));
});

test("a category mismatch is penalised", () => {
  const lost = makeItem({ id: "l1" });
  const wrongCategory = makeItem({ id: "f1", category: "bottle", role: "found" });
  const rightCategory = makeItem({ id: "f2", role: "found" });
  assert.ok(scorePair(lost, wrongCategory, []).total < scorePair(lost, rightCategory, []).total);
});

test("a found item dated well before the loss is discounted", () => {
  const lost = makeItem({ id: "l1", occurredAt: "2026-12-10T12:00:00.000Z" });
  const later = makeItem({ id: "f1", role: "found", occurredAt: "2026-12-10T14:00:00.000Z" });
  const earlier = makeItem({ id: "f2", role: "found", occurredAt: "2026-12-10T02:00:00.000Z" });
  assert.ok(scorePair(lost, earlier, []).total < scorePair(lost, later, []).total);
});

test("the vision reading joins the score when both reports carry one", () => {
  const base = makeItem({ id: "l1" });
  const found = makeItem({ id: "f1", role: "found" });
  const withoutVision = scorePair(base, found, []);
  const withVision = scorePair(
    {
      ...base,
      attrs: {
        category: "wallet",
        colour: "black",
        brand: "Wildcraft",
        marks: ["stitched edge"],
        source: "model",
      },
    },
    {
      ...found,
      attrs: {
        category: "wallet",
        colour: "black",
        brand: "Wildcraft",
        marks: ["stitched edge"],
        source: "model",
      },
    },
    []
  );
  assert.equal(withoutVision.vision, undefined);
  assert.ok(typeof withVision.vision === "number");
  assert.ok(withVision.vision! > 0.5);
});

test("rankMatches returns the best candidate first", () => {
  const lost = makeItem({ id: "l1" });
  const weak = makeItem({ id: "f2", role: "found", category: "bottle", title: "Blue bottle" });
  const strong = makeItem({ id: "f1", role: "found" });
  const ranked = rankMatches(lost, [weak, strong], []);
  assert.equal(ranked[0].found.id, "f1");
  assert.equal(ranked.length, 2);
});

test("weights add up to one", () => {
  const sum = WEIGHTS.severity + WEIGHTS.people + WEIGHTS.waiting;
  assert.ok(Math.abs(sum - 1) < 1e-9);
});

test("a severe request with many people and a long wait scores highest", () => {
  const worst = priorityScore({ severity: 5, people: 500, hours: 8 });
  const middling = priorityScore({ severity: 3, people: 10, hours: 2 });
  const trivial = priorityScore({ severity: 1, people: 0, hours: 0 });
  assert.ok(worst.score > middling.score);
  assert.ok(middling.score > trivial.score);
  assert.ok(worst.score <= 99);
  assert.ok(trivial.score >= 0);
});

test("severity is clamped to the 1 to 5 scale", () => {
  assert.equal(
    priorityScore({ severity: 9, people: 0, hours: 0 }).score,
    priorityScore({ severity: 5, people: 0, hours: 0 }).score
  );
  assert.equal(
    priorityScore({ severity: -3, people: 0, hours: 0 }).score,
    priorityScore({ severity: 1, people: 0, hours: 0 }).score
  );
});

test("people factor grows with the crowd but never passes one", () => {
  assert.ok(peopleFactor(0) < peopleFactor(10));
  assert.ok(peopleFactor(10) < peopleFactor(1000));
  assert.ok(peopleFactor(1000000) <= 1);
  assert.equal(peopleFactor(0), peopleFactor(-5));
});

test("waiting time stops adding weight after six hours", () => {
  assert.equal(
    priorityScore({ severity: 3, people: 20, hours: 6 }).score,
    priorityScore({ severity: 3, people: 20, hours: 48 }).score
  );
});

test("every score carries the reasons that produced it", () => {
  const r = priorityScore({ severity: 4, people: 120, hours: 6 });
  assert.equal(r.reasons.length, 3);
  assert.ok(r.reasons.some((x) => x.includes("Severity 4 of 5")));
  assert.ok(r.reasons.some((x) => x.includes("120 people")));
  assert.ok(r.reasons.some((x) => x.includes("6h")));
});

test("a request with nobody affected still reports severity and waiting", () => {
  const r = priorityScore({ severity: 4, people: 0, hours: 1 });
  assert.ok(!r.reasons.some((x) => x.includes("people affected")));
  assert.equal(r.reasons.length, 2);
});
