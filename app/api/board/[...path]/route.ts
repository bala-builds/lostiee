import { guarded, withJson } from "@/lib/api/handler";
import { patchBoard, readBoard, removeFromBoard, writeBoard } from "@/lib/services/board/board";
type Ctx = { params: Promise<{ path: string[] }> };
export async function GET(req: Request, ctx: Ctx) {
  const { path } = await ctx.params;
  return guarded(() => readBoard(req, path));
}
export async function POST(req: Request, ctx: Ctx) {
  const { path } = await ctx.params;
  return withJson(req, (body) => writeBoard(req, path, body));
}
export async function PATCH(req: Request, ctx: Ctx) {
  const { path } = await ctx.params;
  return guarded(() => patchBoard(req, path));
}
export async function DELETE(req: Request, ctx: Ctx) {
  const { path } = await ctx.params;
  return guarded(() => removeFromBoard(req, path));
}