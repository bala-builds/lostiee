import { withJson } from "@/lib/api/handler";
import { readPhotoObject, savePhoto } from "@/lib/services/photos/store";

/** Photo storage talks to the bucket, so it needs the Node runtime. */
export const runtime = "nodejs";
type Ctx = { params: Promise<{ path: string[] }> };

export async function POST(req: Request) {
  return withJson(req, (body) => savePhoto(body));
}
export async function GET(_req: Request, ctx: Ctx) {
  const { path } = await ctx.params;
  return readPhotoObject(path);
}
