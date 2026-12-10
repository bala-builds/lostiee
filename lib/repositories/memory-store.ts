import type { Attempt, Claim, Item, Match, WatchNotice } from "@/lib/models";
import { newestFirst, type BoardStore } from "@/lib/repositories/store";

/**
 * The board held in memory.
 *
 * Two uses: the tests get a store they can inspect without a network or a
 * database, and a render that happens before a browser or a database exists
 * still answers instead of throwing.
 */
export class MemoryStore implements BoardStore {
  private items = new Map<string, Item>();
  private matches = new Map<string, Match>();
  private claims = new Map<string, Claim>();
  private attempts = new Map<string, Attempt>();
  private notices = new Map<string, WatchNotice>();
  private meta = new Map<string, string>();

  async putItem(item: Item) {
    this.items.set(item.id, item);
  }
  async deleteItem(id: string) {
    this.items.delete(id);
  }
  async getItem(id: string) {
    return this.items.get(id);
  }
  async listItems() {
    return newestFirst([...this.items.values()], (i) => i.createdAt);
  }

  async putMatch(match: Match) {
    this.matches.set(match.id, match);
  }
  async deleteMatch(id: string) {
    this.matches.delete(id);
  }
  async getMatch(id: string) {
    return this.matches.get(id);
  }
  async listMatches() {
    return [...this.matches.values()].sort((a, b) => b.score.total - a.score.total);
  }

  async putClaim(claim: Claim) {
    this.claims.set(claim.id, claim);
  }
  async getClaim(id: string) {
    return this.claims.get(id);
  }
  async listClaims() {
    return newestFirst([...this.claims.values()], (c) => c.createdAt);
  }

  async putAttempt(attempt: Attempt) {
    this.attempts.set(attempt.id, attempt);
  }
  async listAttempts() {
    return newestFirst([...this.attempts.values()], (a) => a.at);
  }

  async putNotice(notice: WatchNotice) {
    this.notices.set(notice.id, notice);
  }
  async listNotices() {
    return newestFirst([...this.notices.values()], (n) => n.at);
  }
  async markNoticeRead(id: string) {
    const row = this.notices.get(id);
    if (row) this.notices.set(id, { ...row, read: true });
  }

  async getMeta(key: string) {
    return this.meta.get(key);
  }
  async setMeta(key: string, value: string) {
    this.meta.set(key, value);
  }

  /** Empty the board, for a test that wants a clean one. */
  reset() {
    this.items.clear();
    this.matches.clear();
    this.claims.clear();
    this.attempts.clear();
    this.notices.clear();
    this.meta.clear();
  }
}

/** The one in-memory board a server render falls back to. */
export const memoryStore = new MemoryStore();
