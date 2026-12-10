import { withJson } from "@/lib/api/handler";
import { readPhoto, visionRequest } from "@/lib/services/vision/read-photo";

/** Photo reading needs the Node runtime. */
export const runtime = "nodejs";
/** Each request is answered fresh, never cached. */
export const dynamic = "force-dynamic";

/** POST /api/vision: read one photo. Parse, call the service, return. */
export async function POST(req: Request) {
  return withJson(req, async (body) => {
    const { photo, hint } = visionRequest(body);
    return readPhoto(photo, hint);
  });
}
