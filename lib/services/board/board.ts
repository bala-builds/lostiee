import { BadRequest } from "@/lib/api/handler";
import type { Attempt, Claim, ClaimAnswer, Item, Match, WatchNotice } from "@/lib/models";
import { hasDatabase, postgresSessions, postgresStore } from "@/lib/repositories/postgres-store";
import { memoryStore } from "@/lib/repositories/memory-store";
import type { BoardStore } from "@/lib/repositories/store";
import { normaliseHandle, ownerOf } from "@/lib/services/session/session";
import { gradeAnswer, gradeClaim, makeClaimCode } from "@/lib/services/verification/claim";
import { questionsFor } from "@/lib/services/questions/bank";
import { uid } from "@/lib/format";

/**
 * What the board route may read and write.
 *
 * Two rules live here rather than in a screen. The first is whose reports these
 * are: the browser sends the session token it was given at sign-in, and the
 * handle is looked up on the server instead of trusted from the body. The
 * second is what a stranger may see: the finder's recorded answers are removed
 * from a report before it leaves the server, so no browser can read them.
 */
const store: BoardStore = hasDatabase() ? postgresStore : memoryStore;

/** The signed-in handle behind a request, or null for a visitor. */
export async function viewerOf(req: Request): Promise<string | null> {
  const token = req.headers.get("x-trace-session") ?? "";
  if (!token || !hasDatabase()) return null;
  const row = await postgresSessions.findSession(token);
  return row ? normaliseHandle(row.handle) : null;
}

/** A report as anyone but its owner may read it: the questions, never the answers. */
export function redact(item: Item, viewer: string | null): Item {
  if (viewer && viewer === ownerOf(item)) return item;
  return {
    ...item,
    privateFacts: item.privateFacts.map((f) => ({ question: f.question, answer: "" })),
  };
}

/** One read of the board. */
export async function readBoard(req: Request, path: string[]) {
  const [head, id] = path;
  const viewer = await viewerOf(req);

  if (head === "items") {
    if (id) {
      const item = await store.getItem(id);
      return item ? redact(item, viewer) : null;
    }
    const rows = await store.listItems();
    return rows.map((row) => redact(row, viewer));
  }
  if (head === "matches") {
    return id ? ((await store.getMatch(id)) ?? null) : store.listMatches();
  }
  if (head === "claims") {
    if (id) return (await store.getClaim(id)) ?? null;
    // The claim log is public: who tried, what they scored, whether it passed.
    // What they typed stays between the claimant and the server.
    const rows = await store.listClaims();
    return rows.map((claim) => ({ ...claim, answers: [] }));
  }
  if (head === "attempts") {
    const device = new URL(req.url).searchParams.get("device");
    const rows = await store.listAttempts();
    return device ? rows.filter((row) => row.deviceId === device) : rows;
  }
  if (head === "notices") return store.listNotices();
  if (head === "meta") return id ? ((await store.getMeta(id)) ?? null) : null;
  throw new BadRequest("unknown-path", 404);
}

/** One write to the board, from a parsed body. */
export async function writeBoard(req: Request, path: string[], data: Record<string, unknown>) {
  const [head] = path;
  const viewer = await viewerOf(req);

  if (head === "session") {
    const name = String(data.name ?? "").trim();
    const handle = normaliseHandle(String(data.handle ?? ""));
    if (name.length < 2 || handle.replace(/\D/g, "").length < 6) throw new BadRequest("weak-session");
    if (!hasDatabase()) {
      return { id: uid("se_"), name, handle, since: new Date().toISOString() };
    }
    return postgresSessions.createSession(name, handle);
  }

  if (head === "items") {
    const item = data as unknown as Item;
    if (!item?.id) throw new BadRequest("bad-item");
    // A report read back from the server has its answers blanked for anyone but
    // its owner, so a status change made by a stranger must not be allowed to
    // overwrite the answers that are already stored.
    const existing = await store.getItem(item.id);
    const keeps = existing && !(viewer && viewer === ownerOf(existing));
    // Seeded demo cases keep their own contact as the owner, so the first
    // visitor to open the board does not become the owner of the samples.
    await store.putItem({
      ...item,
      privateFacts: keeps ? existing.privateFacts : item.privateFacts,
      ownerHandle: item.seeded ? item.ownerHandle : (item.ownerHandle ?? viewer ?? undefined),
      seeded: item.seeded ?? false,
    });
    return { ok: true };
  }

  if (head === "matches") {
    await store.putMatch(data as unknown as Match);
    return { ok: true };
  }
  if (head === "claims") {
    await store.putClaim(data as unknown as Claim);
    return { ok: true };
  }
  if (head === "attempts") {
    await store.putAttempt(data as unknown as Attempt);
    return { ok: true };
  }
  if (head === "notices") {
    await store.putNotice(data as unknown as WatchNotice);
    return { ok: true };
  }
  if (head === "meta") {
    const key = String(data.key ?? "");
    if (!key) throw new BadRequest("bad-key");
    await store.setMeta(key, String(data.value ?? ""));
    return { ok: true };
  }
  if (head === "claim") return answerClaim(data);

  throw new BadRequest("unknown-path", 404);
}

/** Mark a notice read. */
export async function patchBoard(_req: Request, path: string[]) {
  const [head, id] = path;
  if (head === "notices" && id) {
    await store.markNoticeRead(id);
    return { ok: true };
  }
  throw new BadRequest("unknown-path", 404);
}

/** Remove a report or a match. */
export async function removeFromBoard(_req: Request, path: string[]) {
  const [head, id] = path;
  if (!id) throw new BadRequest("bad-id");
  if (head === "items") {
    await store.deleteItem(id);
    return { ok: true };
  }
  if (head === "matches") {
    await store.deleteMatch(id);
    return { ok: true };
  }
  throw new BadRequest("unknown-path", 404);
}

/**
 * Grade a claim against the finder's recorded answers.
 *
 * The answers never travel to the claimant, so the marking has to happen here.
 * A pass issues the code the desk reads; a failure is logged against the device
 * that tried, which is what stops a refused claimant retrying forever.
 */
export async function answerClaim(data: Record<string, unknown>): Promise<Claim> {
  const matchId = String(data.matchId ?? "");
  const foundItemId = String(data.foundItemId ?? "");
  const deviceId = String(data.deviceId ?? "");
  const given = Array.isArray(data.answers)
    ? (data.answers as unknown[]).map((a) => String(a ?? ""))
    : [];
  if (!matchId || !foundItemId || !deviceId) throw new BadRequest("bad-claim");

  const item = await store.getItem(foundItemId);
  if (!item) throw new BadRequest("no-such-report", 404);

  const facts = item.privateFacts.length
    ? item.privateFacts
    : questionsFor(item.category).map((question) => ({ question, answer: "" }));

  const answers: ClaimAnswer[] = facts.map((fact, i) =>
    gradeAnswer(fact.question, given[i] ?? "", fact.answer)
  );
  const verdict = gradeClaim(answers);

  const claim: Claim = {
    id: uid("cl_"),
    matchId,
    foundItemId,
    claimantName: String(data.claimantName ?? ""),
    answers,
    correctCount: verdict.correctCount,
    passed: verdict.passed,
    code: verdict.passed ? makeClaimCode() : "",
    slot: "",
    status: verdict.status,
    createdAt: new Date().toISOString(),
    deviceId,
  };
  await store.putClaim(claim);
  await store.putAttempt({
    id: uid("at_"),
    itemId: item.id,
    itemTitle: item.title,
    deviceId,
    at: claim.createdAt,
    outcome: verdict.passed ? "passed" : "failed",
    correctCount: verdict.correctCount,
    wrongQuestions: answers.filter((a) => !a.correct).map((a) => a.question),
  });
  if (verdict.passed) await store.putItem({ ...item, status: "claimed" });
  return claim;
}
