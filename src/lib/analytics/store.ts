import { promises as fs } from "node:fs";
import path from "node:path";
import type { DayTotal } from "./totals";
import type { Session } from "./types";

/**
 * Where visits are kept. With Upstash Redis credentials in the environment
 * (Vercel's "Upstash for Redis" integration sets KV_REST_API_URL /
 * KV_REST_API_TOKEN; a plain Upstash database gives UPSTASH_REDIS_REST_*),
 * every visit is a JSON value under `visit:<sid>`, indexed by start time in a
 * sorted set. Without them — on this machine — a JSON file in `.analytics/`.
 */

const KEEP_DAYS = 180;
const INDEX = "visits";
/** Names the owner gave visitors and IPs: "v:<visitor id>" or "ip:<hash>" → name. */
const NAMES = "names";
/** Counts of days gone by, kept after their visits expire (totals.ts). */
const DAYS = "days";
const key = (sid: string) => `visit:${sid}`;

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;

type Store = {
  get(sid: string): Promise<Session | null>;
  put(session: Session): Promise<void>;
  list(from: number, to: number): Promise<Session[]>;
  names(): Promise<Record<string, string>>;
  /** An empty name removes it. */
  setName(key: string, name: string): Promise<void>;
  /** When the oldest visit still kept began. */
  firstAt(): Promise<number | null>;
  dayTotals(): Promise<Record<string, DayTotal>>;
  keepDayTotals(days: Record<string, DayTotal>): Promise<void>;
};

async function redis(commands: (string | number)[][]) {
  const res = await fetch(`${REDIS_URL}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
    body: JSON.stringify(commands),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Redis ${res.status}: ${await res.text()}`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  return out.map((row) => {
    if (row.error) throw new Error(row.error);
    return row.result;
  });
}

const redisStore: Store = {
  async get(sid) {
    const [raw] = await redis([["GET", key(sid)]]);
    return typeof raw === "string" ? (JSON.parse(raw) as Session) : null;
  },
  async put(session) {
    await redis([
      ["SET", key(session.sid), JSON.stringify(session), "EX", KEEP_DAYS * 86_400],
      ["ZADD", INDEX, session.start, session.sid],
      ["ZREMRANGEBYSCORE", INDEX, 0, Date.now() - KEEP_DAYS * 86_400_000],
    ]);
  },
  async list(from, to) {
    const [ids] = (await redis([["ZRANGEBYSCORE", INDEX, from, to]])) as [string[]];
    const sessions: Session[] = [];
    for (let i = 0; i < ids.length; i += 200) {
      const chunk = ids.slice(i, i + 200);
      const [rows] = (await redis([["MGET", ...chunk.map(key)]])) as [(string | null)[]];
      for (const raw of rows) if (raw) sessions.push(JSON.parse(raw) as Session);
    }
    return sessions;
  },
  async names() {
    const [flat] = (await redis([["HGETALL", NAMES]])) as [string[]];
    const out: Record<string, string> = {};
    for (let i = 0; i + 1 < (flat ?? []).length; i += 2) out[flat[i]] = flat[i + 1];
    return out;
  },
  async setName(key, name) {
    await redis([name ? ["HSET", NAMES, key, name] : ["HDEL", NAMES, key]]);
  },
  async firstAt() {
    const [row] = (await redis([["ZRANGE", INDEX, 0, 0, "WITHSCORES"]])) as [string[]];
    return row?.length ? Number(row[1]) : null;
  },
  async dayTotals() {
    const [flat] = (await redis([["HGETALL", DAYS]])) as [string[]];
    const out: Record<string, DayTotal> = {};
    for (let i = 0; i + 1 < (flat ?? []).length; i += 2) out[flat[i]] = JSON.parse(flat[i + 1]);
    return out;
  },
  async keepDayTotals(days) {
    await redis([["HSET", DAYS, ...Object.entries(days).flatMap(([day, total]) => [day, JSON.stringify(total)])]]);
  },
};

const FILE = path.join(process.cwd(), ".analytics", "visits.json");
const NAMES_FILE = path.join(process.cwd(), ".analytics", "names.json");
const DAYS_FILE = path.join(process.cwd(), ".analytics", "days.json");

async function readFile(): Promise<Record<string, Session>> {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch {
    return {};
  }
}

// Writes queue up one behind another so two flushes can't interleave.
let writing: Promise<unknown> = Promise.resolve();

const fileStore: Store = {
  async get(sid) {
    return (await readFile())[sid] ?? null;
  },
  put(session) {
    const next = writing.then(async () => {
      const all = await readFile();
      all[session.sid] = session;
      await fs.mkdir(path.dirname(FILE), { recursive: true });
      await fs.writeFile(FILE, JSON.stringify(all));
    });
    writing = next.catch(() => {});
    return next;
  },
  async list(from, to) {
    return Object.values(await readFile()).filter((s) => s.start >= from && s.start <= to);
  },
  async names() {
    try {
      return JSON.parse(await fs.readFile(NAMES_FILE, "utf8"));
    } catch {
      return {};
    }
  },
  async setName(key, name) {
    const all = await this.names();
    if (name) all[key] = name;
    else delete all[key];
    await fs.mkdir(path.dirname(NAMES_FILE), { recursive: true });
    await fs.writeFile(NAMES_FILE, JSON.stringify(all));
  },
  async firstAt() {
    const starts = Object.values(await readFile()).map((s) => s.start);
    return starts.length ? Math.min(...starts) : null;
  },
  async dayTotals() {
    try {
      return JSON.parse(await fs.readFile(DAYS_FILE, "utf8"));
    } catch {
      return {};
    }
  },
  async keepDayTotals(days) {
    const all = { ...(await this.dayTotals()), ...days };
    await fs.mkdir(path.dirname(DAYS_FILE), { recursive: true });
    await fs.writeFile(DAYS_FILE, JSON.stringify(all));
  },
};

export const store: Store = REDIS_URL && REDIS_TOKEN ? redisStore : fileStore;
export const storeKind = REDIS_URL && REDIS_TOKEN ? "redis" : "file";
