import type { Item, Match, MatchScore, WatchNotice } from "@/lib/models";
import { MATCH_THRESHOLD } from "@/lib/services/matching/score";
import { watchNotice } from "@/lib/services/notifications/watch";

/**
 * The storage this module needs, and nothing more.
 *
 * Narrow on purpose: the report path never reads a claim or a notice list, so a
 * test can hand it a five-line in-memory object instead of the whole database.
 */
export interface ReportStore {
  listItems(): Promise<Item[]>;
  putItem(item: Item): Promise<unknown>;
  putMatch(match: Match): Promise<unknown>;
  putNotice(notice: WatchNotice): Promise<unknown>;
}

/**
 * What the report path depends on, passed in rather than imported.
 *
 * Scoring, photo enrichment, ids and the clock are all substitutable, so the
 * match-and-persist rules can be tested without a model, a browser or real time.
 */
export interface ReportDeps {
  store: ReportStore;
  score: (lost: Item, found: Item, corpus: string[]) => MatchScore;
  enrich?: (items: Item[], limit?: number) => Promise<Item[]>;
  newId: (prefix: string) => string;
  now: () => string;
}

/** What happened when a report was submitted. */
export interface SubmitOutcome {
  matched: boolean;
  itemId: string;
  matchId?: string;
  /** How many further open reports this find also matched. */
  otherMatches: number;
}

/**
 * Store a report, score it against the other side of the board, and record any
 * matches and watchlist notices that follow.
 *
 * The rules live here so the screen only collects input: a report is saved
 * first, then compared with every opposite-role report, the best pair becomes
 * the match, and a find additionally wakes every other report it matches.
 */
export async function submitReport(item: Item, deps: ReportDeps): Promise<SubmitOutcome> {
  const all = await deps.store.listItems();
  await deps.store.putItem(item);

  const corpus = all.map((i) => `${i.title} ${i.description}`);
  const othersRaw = all.filter((i) => i.role !== item.role);

  // Read the other side's photos too when a key is present, so the vision
  // signal counts on both records rather than only on this one.
  const others = item.attrs && deps.enrich ? await deps.enrich(othersRaw, 3) : othersRaw;

  const scored = others
    .map((other) => ({
      other,
      score: item.role === "found" ? deps.score(other, item, corpus) : deps.score(item, other, corpus),
    }))
    .sort((a, b) => b.score.total - a.score.total);

  // Keep any vision readings we just made, so they are not paid for twice.
  for (const s of scored) {
    if (s.other.attrs && !othersRaw.find((o) => o.id === s.other.id)?.attrs) {
      await deps.store.putItem(s.other);
    }
  }

  const best = scored[0];
  if (!best || best.score.total < MATCH_THRESHOLD) {
    // Nothing matched. A lost report stays open and watched.
    return { matched: false, itemId: item.id, otherMatches: 0 };
  }

  const matchId = deps.newId("m_");
  await deps.store.putMatch({
    id: matchId,
    lostId: item.role === "lost" ? item.id : best.other.id,
    foundId: item.role === "found" ? item.id : best.other.id,
    score: best.score,
    createdAt: deps.now(),
  });
  await deps.store.putItem({ ...item, status: "matched" });
  await deps.store.putItem({ ...best.other, status: "matched" });

  let otherMatches = 0;
  // A find wakes every report it matches: the best one and any others.
  if (item.role === "found") {
    await deps.store.putNotice(
      watchNotice({
        id: deps.newId("nt_"),
        lostId: best.other.id,
        foundId: item.id,
        matchId,
        lostTitle: best.other.title,
        foundTitle: item.title,
        at: deps.now(),
      })
    );
    for (const s of scored) {
      if (s.score.total < MATCH_THRESHOLD) continue;
      if (s.other.id === best.other.id) continue;
      const extraId = deps.newId("m_");
      await deps.store.putMatch({
        id: extraId,
        lostId: s.other.id,
        foundId: item.id,
        score: s.score,
        createdAt: deps.now(),
      });
      await deps.store.putNotice(
        watchNotice({
          id: deps.newId("nt_"),
          lostId: s.other.id,
          foundId: item.id,
          matchId: extraId,
          lostTitle: s.other.title,
          foundTitle: item.title,
          at: deps.now(),
        })
      );
      otherMatches += 1;
    }
  }

  return { matched: true, itemId: item.id, matchId, otherMatches };
}
