import { randomUUID } from "node:crypto";
import { BadRequest } from "@/lib/api/handler";
import { isPhoto } from "@/lib/api/guard";
import { getObject, putObject, r2Config } from "./r2";

/** The largest photo we keep, after the browser has downscaled and re-encoded it. */
export const MAX_PHOTO_BYTES = 700_000;
/** The smallest thing that is plausibly a photo rather than a broken upload. */
export const MIN_PHOTO_BYTES = 1_000;
/** A key we are willing to read back: reports/<uuid>.<ext> and nothing else. */
const KEY = /^reports\/[0-9a-f-]{36}\.(jpg|png|webp)$/;
/** The base64 image forms the guard already accepts. */
const DATA = /^data:image\/(png|jpeg|webp);base64,/;
const TYPES: Record<string, { type: string; ext: string }> = {
  png: { type: "image/png", ext: "png" },
  jpeg: { type: "image/jpeg", ext: "jpg" },
  webp: { type: "image/webp", ext: "webp" },
};

/** What happened to one upload. A null key means the row keeps its own photo. */
export interface PhotoSave {
  key: string | null;
  stored: boolean;
  reason?: string;
}

/** The bytes, content type and extension behind one base64 photo, or a refusal. */
export function decodePhoto(body: Record<string, unknown>): {
  bytes: Buffer;
  contentType: string;
  ext: string;
} {
  const photo = body.photo;
  if (!isPhoto(photo)) throw new BadRequest("expected-photo");
  const form = DATA.exec(photo);
  if (!form) throw new BadRequest("expected-photo");
  const kind = TYPES[form[1]];
  const bytes = Buffer.from(photo.slice(form[0].length), "base64");
  if (bytes.length > MAX_PHOTO_BYTES) throw new BadRequest("photo-too-large", 413);
  if (bytes.length < MIN_PHOTO_BYTES) throw new BadRequest("photo-too-small");
  return { bytes, contentType: kind.type, ext: kind.ext };
}

/**
 * Store one report photo in the bucket and answer with its key.
 *
 * A deployment with no bucket, or a bucket that is briefly unreachable, is not
 * a failed report: it answers with no key, and the row keeps the photo it
 * already carries. Nothing here deletes an object.
 */
export async function savePhoto(body: Record<string, unknown>): Promise<PhotoSave> {
  const { bytes, contentType, ext } = decodePhoto(body);
  const cfg = r2Config();
  if (!cfg) return { key: null, stored: false, reason: "no-bucket" };
  const key = `reports/${randomUUID()}.${ext}`;
  try {
    await putObject(cfg, key, bytes, contentType);
    return { key, stored: true };
  } catch {
    return { key: null, stored: false, reason: "bucket-unreachable" };
  }
}

/** Serve one stored photo, or a quiet 404 for anything that is not a key we wrote. */
export async function readPhotoObject(path: string[]): Promise<Response> {
  const key = (path ?? []).join("/");
  if (!KEY.test(key)) return new Response("not found", { status: 404 });
  const cfg = r2Config();
  if (!cfg) return new Response("no bucket", { status: 503 });
  try {
    const object = await getObject(cfg, key);
    if (!object) return new Response("not found", { status: 404 });
    return new Response(object.body, {
      headers: {
        "content-type": object.contentType,
        "cache-control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("bucket unreachable", { status: 502 });
  }
}
