import { test } from "node:test";
import assert from "node:assert/strict";
import { LOST_VARIANTS } from "@/lib/variants/lost";
import { DISASTER_VARIANTS } from "@/lib/variants/disaster";

const PLACEHOLDER = /lorem|ipsum|variant \d|placeholder|todo|coming soon/i;

test("there are twenty five of each and every slug is unique", () => {
  assert.equal(LOST_VARIANTS.length, 25);
  assert.equal(DISASTER_VARIANTS.length, 25);
  const slugs = [...LOST_VARIANTS, ...DISASTER_VARIANTS].map((v) => v.slug);
  assert.equal(new Set(slugs).size, 50);
});

test("every lost variant has its own places, categories and seeded items", () => {
  for (const v of LOST_VARIANTS) {
    assert.ok(v.title.length > 2, `${v.slug} needs a title`);
    assert.ok(v.blurb.length > 8, `${v.slug} needs a blurb`);
    assert.ok(v.places.length >= 3, `${v.slug} needs at least three places`);
    assert.ok(v.cats.length >= 3, `${v.slug} needs at least three categories`);
    assert.ok(v.seeds.length >= 3, `${v.slug} needs at least three seeded items`);
    for (const seed of v.seeds) {
      const [title, placeIndex, colour, mark, contents] = seed;
      assert.ok(title.length > 2, `${v.slug}: seed needs a title`);
      assert.ok(placeIndex >= 0 && placeIndex < v.places.length, `${v.slug}: seed place index out of range`);
      assert.ok(colour.length > 1 && mark.length > 3 && contents.length > 3, `${v.slug}: seed details too thin`);
      assert.ok(!PLACEHOLDER.test(`${title} ${mark} ${contents}`), `${v.slug}: placeholder text in a seed`);
    }
  }
});

test("every disaster variant has its own regions, resources and requests", () => {
  for (const v of DISASTER_VARIANTS) {
    assert.ok(v.places.length >= 3, `${v.slug} needs at least three places`);
    assert.ok(v.resources.length >= 3, `${v.slug} needs at least three resources`);
    assert.ok(v.seeds.length >= 3, `${v.slug} needs at least three seeded requests`);
    for (const seed of v.seeds) {
      const [need, placeIndex, people, severity, hours, note] = seed;
      assert.ok(need.length > 3, `${v.slug}: request needs a description`);
      assert.ok(placeIndex >= 0 && placeIndex < v.places.length, `${v.slug}: request place index out of range`);
      assert.ok(people >= 0, `${v.slug}: people cannot be negative`);
      assert.ok(severity >= 1 && severity <= 5, `${v.slug}: severity out of range`);
      assert.ok(hours >= 0, `${v.slug}: waiting time cannot be negative`);
      assert.ok(note.length > 3, `${v.slug}: request needs a note`);
      assert.ok(!PLACEHOLDER.test(`${need} ${note}`), `${v.slug}: placeholder text in a request`);
    }
  }
});

test("no two variants share a title", () => {
  const titles = [...LOST_VARIANTS, ...DISASTER_VARIANTS].map((v) => v.title);
  assert.equal(new Set(titles).size, 50);
});
