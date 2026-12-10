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
      assert.ok(
        colour.length > 1 && mark.length > 3 && contents.length > 3,
        `${v.slug}: seed details too thin`
      );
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
      assert.ok(
        placeIndex >= 0 && placeIndex < v.places.length,
        `${v.slug}: request place index out of range`
      );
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

// The models and configuration: one list each, checked for the invariants the
// screens rely on.

test("the category list is closed, unique and ends with a catch-all", async () => {
  const { CATEGORIES, CATEGORY_IDS, asCategory, isCategory } = await import("@/lib/models/category");
  assert.equal(CATEGORIES.length, 12);
  assert.equal(new Set(CATEGORY_IDS).size, CATEGORY_IDS.length);
  assert.equal(CATEGORY_IDS[CATEGORY_IDS.length - 1], "other");
  assert.equal(isCategory("wallet"), true);
  assert.equal(isCategory("spaceship"), false);
  assert.equal(asCategory("spaceship"), "other");
  assert.equal(asCategory("keys"), "keys");
});

test("every campus place has an id and sits inside Hyderabad", async () => {
  const { PLACES, placeById } = await import("@/lib/places");
  assert.ok(PLACES.length >= 3);
  assert.equal(new Set(PLACES.map((p) => p.id)).size, PLACES.length);
  for (const place of PLACES) {
    assert.ok(place.lat > 17 && place.lat < 17.6, `${place.id} is off campus`);
    assert.ok(place.lng > 78.2 && place.lng < 78.7, `${place.id} is off campus`);
  }
  assert.equal(placeById(PLACES[0].id).id, PLACES[0].id);
});

test("the manifest names the app and points at icons that exist", async () => {
  const { statSync } = await import("node:fs");
  const manifest = JSON.parse((await import("node:fs")).readFileSync("public/manifest.webmanifest", "utf8"));
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "/");
  for (const icon of manifest.icons) {
    assert.ok(statSync(`public${icon.src}`).size > 0, `${icon.src} is missing`);
  }
});

test("the security headers are still applied to every route", async () => {
  const { readFileSync } = await import("node:fs");
  const config = readFileSync("next.config.ts", "utf8");
  for (const header of [
    "X-Content-Type-Options",
    "X-Frame-Options",
    "Referrer-Policy",
    "Permissions-Policy",
    "Cross-Origin-Opener-Policy",
    "Content-Security-Policy",
  ]) {
    assert.ok(config.includes(header), `${header} is missing from next.config.ts`);
  }
  assert.match(config, /frame-ancestors 'none'/);
  assert.match(config, /object-src 'none'/);
  assert.match(config, /source: "\/\(\.\*\)"/);
});

test("the variant registry owns every slug exactly once", async () => {
  const { allSlugs, allVariants, findVariant, variantFamilies, variantsOf } =
    await import("@/lib/variants/registry");
  const slugs = allSlugs();
  assert.equal(slugs.length, 50);
  assert.equal(new Set(slugs).size, 50);
  assert.equal(allVariants().length, 50);

  const lost = findVariant("library");
  assert.equal(lost?.kind, "lost");
  const disaster = findVariant(allVariants().find((e) => e.kind === "disaster")!.variant.slug);
  assert.equal(disaster?.kind, "disaster");
  assert.equal(findVariant("no-such-demo"), null);

  const families = variantFamilies();
  assert.equal(families.length, 2);
  assert.equal(families[0].items.length, 25);
  assert.equal(variantsOf("disaster").length, 25);
});
