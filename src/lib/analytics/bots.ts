import type { PageView, Session } from "./types";

/**
 * Which visits were machines, not people. Bots that name themselves are
 * turned away at /api/track (ua.ts); these are the ones that run the page in a
 * real-looking browser — link previews and scanners (Facebook checks every
 * shared link from its data centers), crawlers, uptime and SEO tools. They are
 * kept in the store but left out of every number on /dashboard.
 *
 * Worked out when the dashboard is read rather than when a visit is stored,
 * so a change here applies to every visit already kept. No single sign is
 * proof, so each rule pairs a sign of a machine with the absence of a person.
 */

export type BotReason = "headless" | "datacenter" | "link-preview" | "burst" | "no-interaction";

/**
 * Small towns that are known for their data centers, not their visitors: a
 * visit "from" one of them came from a server. Big cities that also host data
 * centers (Dublin, Frankfurt, Fort Worth…) are left out — people live there.
 */
const DATACENTER_TOWNS = new Set(
  [
    // Meta
    "Prineville", "Forest City", "Altoona", "Clonee", "Luleå", "Lulea", "Papillion", "Los Lunas",
    "Eagle Mountain", "Kuna", "Sandston", "Stanton Springs", "Social Circle", "New Albany", "Gallatin",
    // Google
    "Council Bluffs", "The Dalles", "Lenoir", "Moncks Corner", "Pryor", "Lithia Springs", "Hamina",
    "Saint-Ghislain", "Eemshaven", "Middenmeer",
    // Amazon
    "Ashburn", "Boardman", "Hilliard", "Hermiston", "Umatilla",
    // Microsoft, Apple
    "Boydton", "Maiden",
  ].map((town) => town.toLowerCase()),
);

/** In-app browsers a real person on that app would be using. */
export function inAppOf(ua: string) {
  if (/FBAN|FBAV|FB_IAB|FBIOS/.test(ua)) return /Messenger/.test(ua) ? "messenger" : "facebook";
  if (/Instagram/.test(ua)) return "instagram";
  if (/Zalo/i.test(ua)) return "zalo";
  if (/musical_ly|BytedanceWebview|TikTok/i.test(ua)) return "tiktok";
  if (/LinkedInApp/.test(ua)) return "linkedin";
  if (/Line\//.test(ua)) return "line";
  return "";
}

const total = (s: Session, f: (p: PageView) => number) => s.pages.reduce((n, p) => n + f(p), 0);

/** Any input at all: a key, a pointer, a touch, a click or a scroll. */
function touched(s: Session) {
  return s.pages.some(
    (p) => p.firstInput !== undefined || p.moves.length > 0 || p.clicks.length > 0 || p.scrolls.length > 1,
  );
}

/** Enough input that a script would have to work at faking it. */
function clearlyHuman(s: Session) {
  const moves = total(s, (p) => p.moves.length);
  const clicks = total(s, (p) => p.clicks.length);
  const scrolls = total(s, (p) => p.scrolls.length);
  const active = total(s, (p) => p.active);
  return moves >= 10 || clicks >= 1 || (scrolls >= 3 && active >= 5000);
}

const linuxDesktop = (s: Session) => s.device === "desktop" && s.os === "Linux";

/**
 * Visits that arrived together: three or more from one place on one browser
 * within two minutes, or four or more from one referring site within five.
 */
function bursts(sessions: Session[]) {
  const out = new Set<string>();
  const sorted = [...sessions].sort((a, b) => a.start - b.start);
  const mark = (key: (s: Session) => string, size: number, windowMs: number) => {
    const groups = new Map<string, Session[]>();
    for (const s of sorted) {
      const k = key(s);
      if (!k) continue;
      groups.set(k, [...(groups.get(k) ?? []), s]);
    }
    for (const list of groups.values()) {
      for (let i = 0; i + size - 1 < list.length; i++) {
        if (list[i + size - 1].start - list[i].start <= windowMs) {
          for (let j = i; j < i + size; j++) out.add(list[j].sid);
        }
      }
    }
  };
  mark((s) => (s.geo.city ? `${s.geo.city}|${s.os}|${s.browser}` : ""), 3, 2 * 60_000);
  mark((s) => s.ref, 4, 5 * 60_000);
  return out;
}

/** sid → why it is a bot, for every visit judged one. */
export function classifyBots(sessions: Session[]) {
  const reasons = new Map<string, BotReason>();
  const together = bursts(sessions);
  for (const s of sessions) {
    const person = touched(s);
    const sure = clearlyHuman(s);
    const town = DATACENTER_TOWNS.has((s.geo.city ?? "").toLowerCase());
    const active = total(s, (p) => p.active);
    let reason: BotReason | null = null;
    if (s.hints?.length) reason = "headless";
    else if (town && !sure) reason = "datacenter";
    // A link opened from Facebook outside Facebook's own app, with nobody
    // using it: Facebook's link checker. (Visits stored before the app was
    // recorded have no `app` and skip this.)
    else if (s.app === "" && /facebook\.com$/.test(s.ref) && !sure) reason = "link-preview";
    else if (linuxDesktop(s) && together.has(s.sid)) reason = "burst";
    else if (!person && (together.has(s.sid) || linuxDesktop(s) || active < 3000)) reason = "no-interaction";
    if (reason) reasons.set(s.sid, reason);
  }
  return reasons;
}
