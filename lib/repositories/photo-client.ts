/**
 * Send one downscaled photo to the bucket, and answer with its key.
 *
 * Failure is quiet on purpose: the report still files with the photo inside its
 * own row, so a bucket hiccup never costs someone their report.
 */
export async function uploadPhoto(photo: string): Promise<{ key: string | null }> {
  try {
    const res = await fetch("/api/photos/upload", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ photo }),
    });
    if (!res.ok) return { key: null };
    const body = (await res.json()) as { key?: string | null };
    return { key: body.key ?? null };
  } catch {
    return { key: null };
  }
}
