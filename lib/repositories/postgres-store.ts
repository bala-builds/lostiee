import { neon } from "@neondatabase/serverless";
import type { Attempt, Claim, Item, Match, WatchNotice } from "@/lib/models";
import { newestFirst, type BoardStore, type SessionStore } from "@/lib/repositories/store";

/**
 * The board in Postgres, on the database the Vercel project is connected to.
 *
 * The tables are created on the first request that needs them, so a fresh
 * database and an old one take the same code path. The finder's private answers
 * live in their own table: a report can be read without them, and only the
 * owner's request joins them back in.
 */
const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL ?? "";

function db() {
  if (!url) throw new Error("no-database");
  return neon(url);
}

let schemaReady: Promise<void> | null = null;

/** Create the tables once per process. Safe to call on every request. */
export function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    const sql = db();
    schemaReady = (async () => {
      await sql`create table if not exists items (
        id text primary key,
        ref text not null,
        role text not null,
        title text not null,
        description text not null,
        category text not null,
        place_id text not null,
        place_label text not null,
        lat double precision not null,
        lng double precision not null,
        occurred_at timestamptz not null,
        photo text not null,
        photo_key text,
        signature jsonb not null,
        contact_name text not null,
        contact_handle text not null,
        owner_handle text,
        attrs jsonb,
        status text not null,
        created_at timestamptz not null,
        seeded boolean not null default false
      )`;
      await sql`create table if not exists private_facts (
        item_id text not null references items(id) on delete cascade,
        position int not null,
        question text not null,
        answer text not null,
        primary key (item_id, position)
      )`;
      await sql`create table if not exists matches (
        id text primary key,
        lost_id text not null,
        found_id text not null,
        score jsonb not null,
        created_at timestamptz not null
      )`;
      await sql`create table if not exists claims (
        id text primary key,
        match_id text not null,
        found_item_id text not null,
        claimant_name text not null,
        answers jsonb not null,
        correct_count int not null,
        passed boolean not null,
        code text not null,
        slot text not null,
        status text not null,
        created_at timestamptz not null,
        device_id text not null
      )`;
      await sql`create table if not exists attempts (
        id text primary key,
        item_id text not null,
        item_title text,
        device_id text not null,
        at timestamptz not null,
        outcome text not null,
        wrong_questions jsonb,
        correct_count int
      )`;
      await sql`create table if not exists notices (
        id text primary key,
        payload jsonb not null,
        at timestamptz not null,
        read boolean not null default false
      )`;
      await sql`create table if not exists meta (
        key text primary key,
        value text not null
      )`;
      await sql`create table if not exists sessions (
        id text primary key,
        name text not null,
        handle text not null,
        created_at timestamptz not null,
        last_seen_at timestamptz not null
      )`;
      await sql`create index if not exists items_created_at on items (created_at desc)`;
      await sql`create index if not exists attempts_device on attempts (device_id, item_id)`;
    })().catch((e) => {
      schemaReady = null;
      throw e;
    });
  }
  return schemaReady;
}

type ItemRow = {
  id: string;
  ref: string;
  role: string;
  title: string;
  description: string;
  category: string;
  place_id: string;
  place_label: string;
  lat: number;
  lng: number;
  occurred_at: string;
  photo: string;
  photo_key: string | null;
  signature: Item["signature"];
  contact_name: string;
  contact_handle: string;
  owner_handle: string | null;
  attrs: Item["attrs"] | null;
  status: string;
  created_at: string;
  seeded: boolean;
};

function toItem(row: ItemRow, facts: { question: string; answer: string }[]): Item {
  return {
    id: row.id,
    ref: row.ref,
    role: row.role as Item["role"],
    title: row.title,
    description: row.description,
    category: row.category as Item["category"],
    placeId: row.place_id,
    placeLabel: row.place_label,
    lat: Number(row.lat),
    lng: Number(row.lng),
    occurredAt: new Date(row.occurred_at).toISOString(),
    photo: row.photo,
    photoKey: row.photo_key ?? undefined,
    signature: row.signature,
    contactName: row.contact_name,
    contactHandle: row.contact_handle,
    ownerHandle: row.owner_handle ?? undefined,
    privateFacts: facts,
    attrs: row.attrs ?? undefined,
    status: row.status as Item["status"],
    createdAt: new Date(row.created_at).toISOString(),
    seeded: row.seeded,
  };
}

/** The facts for a set of reports, in the order the finder recorded them. */
async function factsFor(ids: string[]) {
  const out = new Map<string, { question: string; answer: string }[]>();
  if (ids.length === 0) return out;
  const sql = db();
  const rows = await sql`
    select item_id, question, answer from private_facts
    where item_id = any(${ids}::text[]) order by item_id, position`;
  for (const r of rows as { item_id: string; question: string; answer: string }[]) {
    const list = out.get(r.item_id) ?? [];
    list.push({ question: r.question, answer: r.answer });
    out.set(r.item_id, list);
  }
  return out;
}

async function readItems(where?: string, param?: string): Promise<Item[]> {
  const sql = db();
  const rows = (where
    ? await sql`select * from items where id = ${param as string}`
    : await sql`select * from items order by created_at desc`) as ItemRow[];
  const facts = await factsFor(rows.map((r) => r.id));
  return rows.map((r) => toItem(r, facts.get(r.id) ?? []));
}

export const postgresStore: BoardStore = {
  async putItem(item: Item) {
    await ensureSchema();
    const sql = db();
    await sql`insert into items (id, ref, role, title, description, category, place_id, place_label,
        lat, lng, occurred_at, photo, photo_key, signature, contact_name, contact_handle, owner_handle,
        attrs, status, created_at, seeded)
      values (${item.id}, ${item.ref}, ${item.role}, ${item.title}, ${item.description},
        ${item.category}, ${item.placeId}, ${item.placeLabel}, ${item.lat}, ${item.lng},
        ${item.occurredAt}, ${item.photo}, ${item.photoKey ?? null}, ${JSON.stringify(item.signature)}::jsonb,
        ${item.contactName}, ${item.contactHandle}, ${item.ownerHandle ?? null},
        ${item.attrs ? JSON.stringify(item.attrs) : null}::jsonb, ${item.status},
        ${item.createdAt}, ${item.seeded ?? false})
      on conflict (id) do update set
        title = excluded.title, description = excluded.description, category = excluded.category,
        place_id = excluded.place_id, place_label = excluded.place_label, lat = excluded.lat,
        lng = excluded.lng, occurred_at = excluded.occurred_at, photo = excluded.photo,
        photo_key = excluded.photo_key, signature = excluded.signature, contact_name = excluded.contact_name,
        contact_handle = excluded.contact_handle, owner_handle = excluded.owner_handle,
        attrs = excluded.attrs, status = excluded.status`;
    await sql`delete from private_facts where item_id = ${item.id}`;
    for (const [position, fact] of item.privateFacts.entries()) {
      await sql`insert into private_facts (item_id, position, question, answer)
        values (${item.id}, ${position}, ${fact.question}, ${fact.answer})`;
    }
  },

  async deleteItem(id: string) {
    await ensureSchema();
    await db()`delete from items where id = ${id}`;
  },

  async getItem(id: string) {
    const rows = await readItems("id", id);
    return rows[0];
  },

  async listItems() {
    await ensureSchema();
    return readItems();
  },

  async putMatch(match: Match) {
    await ensureSchema();
    const sql = db();
    await sql`insert into matches (id, lost_id, found_id, score, created_at)
      values (${match.id}, ${match.lostId}, ${match.foundId},
        ${JSON.stringify(match.score)}::jsonb, ${match.createdAt})
      on conflict (id) do update set score = excluded.score`;
  },

  async deleteMatch(id: string) {
    await ensureSchema();
    await db()`delete from matches where id = ${id}`;
  },

  async getMatch(id: string) {
    await ensureSchema();
    const rows = (await db()`select * from matches where id = ${id}`) as {
      id: string;
      lost_id: string;
      found_id: string;
      score: Match["score"];
      created_at: string;
    }[];
    const row = rows[0];
    if (!row) return undefined;
    return {
      id: row.id,
      lostId: row.lost_id,
      foundId: row.found_id,
      score: row.score,
      createdAt: new Date(row.created_at).toISOString(),
    };
  },

  async listMatches() {
    await ensureSchema();
    const rows = (await db()`select * from matches`) as {
      id: string;
      lost_id: string;
      found_id: string;
      score: Match["score"];
      created_at: string;
    }[];
    return rows
      .map((row) => ({
        id: row.id,
        lostId: row.lost_id,
        foundId: row.found_id,
        score: row.score,
        createdAt: new Date(row.created_at).toISOString(),
      }))
      .sort((a, b) => b.score.total - a.score.total);
  },

  async putClaim(claim: Claim) {
    await ensureSchema();
    const sql = db();
    await sql`insert into claims (id, match_id, found_item_id, claimant_name, answers,
        correct_count, passed, code, slot, status, created_at, device_id)
      values (${claim.id}, ${claim.matchId}, ${claim.foundItemId}, ${claim.claimantName},
        ${JSON.stringify(claim.answers)}::jsonb, ${claim.correctCount}, ${claim.passed},
        ${claim.code}, ${claim.slot}, ${claim.status}, ${claim.createdAt}, ${claim.deviceId})
      on conflict (id) do nothing`;
  },

  async getClaim(id: string) {
    await ensureSchema();
    const rows = (await db()`select * from claims where id = ${id}`) as ClaimRow[];
    return rows[0] ? toClaim(rows[0]) : undefined;
  },

  async listClaims() {
    await ensureSchema();
    const rows = (await db()`select * from claims`) as ClaimRow[];
    return newestFirst(rows.map(toClaim), (c) => c.createdAt);
  },

  async putAttempt(attempt: Attempt) {
    await ensureSchema();
    const sql = db();
    await sql`insert into attempts (id, item_id, item_title, device_id, at, outcome,
        wrong_questions, correct_count)
      values (${attempt.id}, ${attempt.itemId}, ${attempt.itemTitle ?? null}, ${attempt.deviceId},
        ${attempt.at}, ${attempt.outcome},
        ${attempt.wrongQuestions ? JSON.stringify(attempt.wrongQuestions) : null}::jsonb,
        ${attempt.correctCount ?? null})
      on conflict (id) do nothing`;
  },

  async listAttempts() {
    await ensureSchema();
    const rows = (await db()`select * from attempts`) as AttemptRow[];
    return newestFirst(
      rows.map((row) => ({
        id: row.id,
        itemId: row.item_id,
        itemTitle: row.item_title ?? undefined,
        deviceId: row.device_id,
        at: new Date(row.at).toISOString(),
        outcome: row.outcome as Attempt["outcome"],
        wrongQuestions: row.wrong_questions ?? undefined,
        correctCount: row.correct_count ?? undefined,
      })),
      (a) => a.at
    );
  },

  async putNotice(notice: WatchNotice) {
    await ensureSchema();
    const sql = db();
    await sql`insert into notices (id, payload, at, read)
      values (${notice.id}, ${JSON.stringify(notice)}::jsonb, ${notice.at}, ${notice.read})
      on conflict (id) do update set read = excluded.read`;
  },

  async listNotices() {
    await ensureSchema();
    const rows = (await db()`select * from notices`) as { payload: WatchNotice; read: boolean; at: string }[];
    return newestFirst(
      rows.map((row) => ({ ...row.payload, read: row.read })),
      (n) => n.at
    );
  },

  async markNoticeRead(id: string) {
    await ensureSchema();
    await db()`update notices set read = true where id = ${id}`;
  },

  async getMeta(key: string) {
    await ensureSchema();
    const rows = (await db()`select value from meta where key = ${key}`) as { value: string }[];
    return rows[0]?.value;
  },

  async setMeta(key: string, value: string) {
    await ensureSchema();
    await db()`insert into meta (key, value) values (${key}, ${value})
      on conflict (key) do update set value = excluded.value`;
  },
};

type ClaimRow = {
  id: string;
  match_id: string;
  found_item_id: string;
  claimant_name: string;
  answers: Claim["answers"];
  correct_count: number;
  passed: boolean;
  code: string;
  slot: string;
  status: string;
  created_at: string;
  device_id: string;
};

type AttemptRow = {
  id: string;
  item_id: string;
  item_title: string | null;
  device_id: string;
  at: string;
  outcome: string;
  wrong_questions: string[] | null;
  correct_count: number | null;
};

function toClaim(row: ClaimRow): Claim {
  return {
    id: row.id,
    matchId: row.match_id,
    foundItemId: row.found_item_id,
    claimantName: row.claimant_name,
    answers: row.answers,
    correctCount: row.correct_count,
    passed: row.passed,
    code: row.code,
    slot: row.slot,
    status: row.status as Claim["status"],
    createdAt: new Date(row.created_at).toISOString(),
    deviceId: row.device_id,
  };
}

/** Sign-ins: one row per device that typed a name and a number. */
export const postgresSessions: SessionStore = {
  async createSession(name: string, handle: string) {
    await ensureSchema();
    const sql = db();
    const id = `se_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
    const now = new Date().toISOString();
    await sql`insert into sessions (id, name, handle, created_at, last_seen_at)
      values (${id}, ${name}, ${handle}, ${now}, ${now})`;
    return { id, name, handle, since: now };
  },

  async findSession(id: string) {
    if (!id) return undefined;
    await ensureSchema();
    const rows = (await db()`select id, name, handle, created_at from sessions where id = ${id}`) as {
      id: string;
      name: string;
      handle: string;
      created_at: string;
    }[];
    const row = rows[0];
    if (!row) return undefined;
    return { id: row.id, name: row.name, handle: row.handle, since: new Date(row.created_at).toISOString() };
  },
};

/** Whether a database is configured at all. */
export function hasDatabase(): boolean {
  return Boolean(url);
}
