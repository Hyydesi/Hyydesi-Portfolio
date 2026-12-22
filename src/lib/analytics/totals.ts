import { classifyBots } from "./bots";
import { store } from "./store";
import type { Session } from "./types";

/**
 * Everything the site has ever had: page views, visits and visitors since the
 * first one, bots left out, whatever range or filter the dashboard is on.
 *
 * Visits expire (store.ts), so the total can't just be counted from them. A
 * day is counted once it is a week old and its count kept for good; only the
 * last week is counted fresh each time. The week's wait is for the bot rules,
 * which can recognise a visit by the ones that came days after it.
 */

/** Raise when bots.ts changes, so the days still stored are counted again. */
const RULES = 1;

const DAY = 86_400_000;
/** Days on either side of a visit that count towards judging it a bot. */
const CONTEXT = 7;

/** One settled day (whole days since 1970, UTC). */
export type DayTotal = { rules: number; views: number; visits: number; vids: string[] };
export type Totals = { views: number; visits: number; visitors: number; since: number | null };

const dayOf = (t: number) => Math.floor(t / DAY);

/** The visits that started from `first` up to and including `last`, less the bots. */
function people(sessions: Session[], first: number, last: number) {
  const near = sessions.filter((s) => {
    const day = dayOf(s.start);
    return day >= first - CONTEXT + 1 && day <= last + CONTEXT - 1;
  });
  const bots = classifyBots(near);
  return near.filter((s) => dayOf(s.start) >= first && dayOf(s.start) <= last && !bots.has(s.sid));
}

const count = (sessions: Session[]): DayTotal => ({
  rules: RULES,
  views: sessions.reduce((n, s) => n + s.pages.length, 0),
  visits: sessions.length,
  vids: [...new Set(sessions.map((s) => s.vid))],
});

/** `loaded` is every visit since `loadedFrom`, two weeks back or more. */
export async function totals(loaded: Session[], loadedFrom: number, now: number): Promise<Totals> {
  const [kept, firstAt] = await Promise.all([store.dayTotals(), store.firstAt()]);
  const today = dayOf(now);
  const settled = today - CONTEXT;

  // The oldest day still stored may have half expired: a count already kept
  // for it is the better one, even under older rules.
  const missing: number[] = [];
  if (firstAt !== null) {
    const first = dayOf(firstAt);
    for (let day = first; day <= settled; day++) {
      const had = kept[day];
      if (!had || (had.rules !== RULES && day > first)) missing.push(day);
    }
  }
  if (missing.length) {
    const from = (missing[0] - CONTEXT) * DAY;
    const sessions = from >= loadedFrom ? loaded : await store.list(from, now);
    const fresh: Record<string, DayTotal> = {};
    for (const day of missing) fresh[day] = count(people(sessions, day, day));
    await store.keepDayTotals(fresh);
    Object.assign(kept, fresh);
  }

  const days = Object.entries(kept)
    .filter(([day]) => Number(day) <= settled)
    .map(([, total]) => total);
  days.push(count(people(loaded, settled + 1, today)));

  const starts = Object.keys(kept).map((day) => Number(day) * DAY);
  if (firstAt !== null) starts.push(firstAt);
  return {
    views: days.reduce((n, d) => n + d.views, 0),
    visits: days.reduce((n, d) => n + d.visits, 0),
    visitors: new Set(days.flatMap((d) => d.vids)).size,
    since: starts.length ? Math.min(...starts) : null,
  };
}
