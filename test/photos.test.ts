import test from "node:test";
import assert from "node:assert/strict";
import { BadRequest } from "@/lib/api/handler";
import { decodePhoto, MAX_PHOTO_BYTES, readPhotoObject } from "@/lib/services/photos/store";
import { photoSrc } from "@/lib/services/photos/src";
import { objectPath } from "@/lib/services/photos/r2";

const jpeg = (bytes: number) => `data:image/jpeg;base64,${Buffer.alloc(bytes, 7).toString("base64")}`;

test("a small jpeg is decoded with its own type and extension", () => {
  const photo = decodePhoto({ photo: jpeg(1_200) });
  assert.equal(photo.bytes.length, 1_200);
  assert.equal(photo.contentType, "image/jpeg");
  assert.equal(photo.ext, "jpg");
});

test("a png keeps its own type", () => {
  const photo = decodePhoto({ photo: `data:image/png;base64,${Buffer.alloc(1_100, 3).toString("base64")}` });
  assert.equal(photo.contentType, "image/png");
  assert.equal(photo.ext, "png");
});

test("anything that is not a base64 photo is refused", () => {
  assert.throws(() => decodePhoto({ photo: "https://example.com/a.jpg" }), BadRequest);
  assert.throws(() => decodePhoto({}), BadRequest);
});

test("a photo over the cap is refused before it reaches the bucket", () => {
  assert.throws(() => decodePhoto({ photo: jpeg(MAX_PHOTO_BYTES + 1) }), (e: unknown) => {
    return e instanceof BadRequest && e.status === 413;
  });
});

test("a photo too small to be real is refused", () => {
  assert.throws(() => decodePhoto({ photo: jpeg(200) }), BadRequest);
});

test("a report with a key loads its photo from the bucket", () => {
  assert.equal(photoSrc({ photoKey: "reports/a.jpg", photo: "data:image/jpeg;base64,AA" }), "/api/photos/reports/a.jpg");
  assert.equal(photoSrc({ photo: "data:image/jpeg;base64,AA" }), "data:image/jpeg;base64,AA");
});

test("only keys we wrote are read back", async () => {
  const bad = await readPhotoObject(["reports", "..", "..", "secrets.txt"]);
  assert.equal(bad.status, 404);
  const escape = await readPhotoObject(["../etc/passwd"]);
  assert.equal(escape.status, 404);
});

test("an object path is built from the bucket and the key, segment by segment", () => {
  assert.equal(objectPath("trace-photos", "reports/a b.jpg"), "/trace-photos/reports/a%20b.jpg");
});
