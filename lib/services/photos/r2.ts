import { createHash, createHmac } from "node:crypto";

/** The bucket this deployment writes photos to, as read from the environment. */
export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
}

/**
 * The bucket settings, or null when the deployment has none.
 *
 * Null is a normal state, not an error: the report path then keeps the photo
 * inside the database row the way it always did, so a deployment without a
 * bucket still files reports.
 */
export function r2Config(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET?.trim();
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) return null;
  return { accountId, accessKeyId, secretAccessKey, bucket };
}

const REGION = "auto";
const SERVICE = "s3";
const EMPTY = createHash("sha256").update(new Uint8Array()).digest("hex");

function hash(data: string | Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

function hmac(key: string | Buffer, data: string): Buffer {
  return createHmac("sha256", key).update(data).digest();
}

/** The path one object occupies, encoded segment by segment. */
export function objectPath(bucket: string, key: string): string {
  const segments = key.split("/").map((part) => encodeURIComponent(part));
  return `/${encodeURIComponent(bucket)}/${segments.join("/")}`;
}

/** One request signed the S3 way: Signature Version 4, region "auto". */
function sign(cfg: R2Config, method: string, key: string, payloadHash: string, contentType?: string) {
  const host = `${cfg.accountId}.r2.cloudflarestorage.com`;
  const path = objectPath(cfg.bucket, key);
  const amzDate = new Date().toISOString().replace(/[:-]|\.\d{3}/g, "");
  const day = amzDate.slice(0, 8);
  const headers: Record<string, string> = {
    host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };
  if (contentType) headers["content-type"] = contentType;
  const names = Object.keys(headers).sort();
  const canonicalHeaders = names.map((name) => `${name}:${headers[name].trim()}\n`).join("");
  const signedHeaders = names.join(";");
  const canonicalRequest = [method, path, "", canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const scope = `${day}/${REGION}/${SERVICE}/aws4_request`;
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, hash(canonicalRequest)].join("\n");
  const kDate = hmac(`AWS4${cfg.secretAccessKey}`, day);
  const kSigning = hmac(hmac(hmac(kDate, REGION), SERVICE), "aws4_request");
  const signature = createHmac("sha256", kSigning).update(toSign).digest("hex");
  return {
    url: `https://${host}${path}`,
    headers: {
      ...headers,
      authorization:
        `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${scope}, ` +
        `SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
  };
}

/** Write one object, throwing when the bucket refuses it. */
export async function putObject(
  cfg: R2Config,
  key: string,
  bytes: Uint8Array,
  contentType: string
): Promise<void> {
  const signed = sign(cfg, "PUT", key, hash(bytes), contentType);
  const body = new Uint8Array(bytes).buffer;
  const res = await fetch(signed.url, { method: "PUT", headers: signed.headers, body });
  if (!res.ok) throw new Error(`r2 put ${res.status}`);
}

/** Read one object, or null when the bucket does not have it. */
export async function getObject(
  cfg: R2Config,
  key: string
): Promise<{ body: ArrayBuffer; contentType: string } | null> {
  const signed = sign(cfg, "GET", key, EMPTY);
  const res = await fetch(signed.url, { method: "GET", headers: signed.headers });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`r2 get ${res.status}`);
  const contentType = res.headers.get("content-type") ?? "application/octet-stream";
  return { body: await res.arrayBuffer(), contentType };
}
