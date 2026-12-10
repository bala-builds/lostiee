import type { Claim, Item } from "@/lib/models";

/** One row of the public claim log: who tried, on what, and how it ended. */
export interface ClaimRecord {
  id: string;
  itemId: string;
  title: string;
  outcome: "passed" | "failed";
  at: string;
  /** The handover code, and only for a claim that passed. */
  code?: string;
  correctCount: number;
  deviceId: string;
}

/**
 * The one list both Claims and Trust read.
 *
 * A claim is written for every graded attempt, passed or refused, so this is
 * the single source for the log and for the counts above it. Two pages reading
 * two different tables is how one page ends up saying "1 verified" over an
 * empty log.
 */
export function claimRecords(claims: Claim[], items: Item[]): ClaimRecord[] {
  const titles = new Map(items.map((i) => [i.id, i.title]));
  return claims
    .map((c) => ({
      id: c.id,
      itemId: c.foundItemId,
      title: titles.get(c.foundItemId) ?? "Case",
      outcome: c.passed ? ("passed" as const) : ("failed" as const),
      at: c.createdAt,
      code: c.passed ? c.code : undefined,
      correctCount: c.correctCount ?? 0,
      deviceId: c.deviceId,
    }))
    .sort((a, b) => (a.at < b.at ? 1 : -1));
}

/** The numbers above the log, counted from the same rows the log shows. */
export function claimStats(records: ClaimRecord[]) {
  const passed = records.filter((r) => r.outcome === "passed");
  const failed = records.filter((r) => r.outcome === "failed");
  return {
    passed: passed.length,
    failed: failed.length,
    total: records.length,
    guarded: new Set(failed.map((r) => r.itemId)).size,
  };
}
