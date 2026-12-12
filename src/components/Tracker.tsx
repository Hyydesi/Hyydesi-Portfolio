"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  BANDS,
  DEAD,
  GAZE_POINTER,
  GAZE_PREDICTED,
  RAGE,
  type Beacon,
  type PageView,
} from "@/lib/analytics/types";

/**
 * Visit analytics for /dashboard. Watches each page the visitor sees — how
 * long they stay, how far they scroll, which parts of the page sit on screen,
 * where the pointer goes and what gets clicked — and sends it to /api/track
 * every few seconds and when the tab is hidden or closed.
 *
 * Gaze is estimated, not measured: there is no camera. Twice a second, while
 * the window is steady (not mid-scroll), it is placed where eye-tracking
 * studies find the eyes most likely are — on the pointer while the pointer is
 * moving (eyes and mouse travel together most of the time), on a finger that
 * just touched, and otherwise on the reading focus of the window: a little
 * above the middle, on the content there, toward the left of a text block
 * where reading lines begin. Each sample also credits the element under it
 * (an "area of interest") with dwell time and the time it was first looked at.
 *
 * Nothing is sent from inside a frame (the dashboard's own previews), from an
 * automated browser, or from a browser that has opened the dashboard: the
 * owner's own visits would only muddy the numbers.
 */

const ENDPOINT = "/api/track";
/** A visit ends after this long without activity; the next one is a new visit. */
const VISIT_GAP_MS = 30 * 60_000;
/** Time stops counting as "active" after this long without input. */
const IDLE_MS = 2 * 60_000;
const FLUSH_MS = 15_000;
const MOVE_EVERY_MS = 150;
const SCROLL_EVERY_MS = 250;
const GAZE_EVERY_MS = 500;
const MAX_MOVES = 400;
const MAX_CLICKS = 150;
const MAX_SCROLLS = 300;
const MAX_GAZE = 600;
const MAX_AOI = 60;
/** The eyes follow the pointer for this long after it last moved. */
const POINTER_GAZE_MS = 2000;
const TOUCH_GAZE_MS = 1000;
/** Scrolling faster than this (px per gaze tick) is skimming: no fixation. */
const SKIM_PX = 600;
/** Where reading focus sits in a still window, as a share of its height. */
const FOCUS_Y = 0.4;
/** Three clicks this close in time and space are a rage click. */
const RAGE_MS = 800;
const RAGE_PX = 40;
const RAGE_COUNT = 3;
const SCROLL_BACK_PX = 300;

export const NO_TRACK_KEY = "hyy-no-track";
const VID_KEY = "hyy-vid";
const VISITS_KEY = "hyy-visits";
const SID_KEY = "hyy-sid";
const LAST_KEY = "hyy-last";

/** Elements that count as an area of interest, nearest first. */
const AOI = "[data-aoi], a, button, [role='button'], img, video, canvas, h1, h2, h3, h4, p, li, figure";
/** Where no element above matches, the region around it stands in. */
const REGION = "section, article, header, footer, nav, aside, [id]";
const TEXTUAL = new Set(["P", "LI", "H1", "H2", "H3", "H4"]);
const GENERIC_ALT = /^(image|img|photo|picture|thumbnail)?$/i;
const INTERACTIVE =
  "a, button, input, select, textarea, label, summary, video, [role], [onclick], [tabindex], [contenteditable]";
/** What looks like it might do something when clicked. */
const LOOKS_CLICKABLE = "img, picture, svg, canvas, figure, h1, h2, h3, h4, p, li, span, strong, em";

/** The first page seen in this document gets the load-time vitals. */
let landing = true;

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

function shouldTrack() {
  if (window.self !== window.top) return false;
  if (navigator.webdriver) return false;
  return read(NO_TRACK_KEY) !== "1";
}

/** The visitor, and this visit — a new one after `VISIT_GAP_MS` away. */
function identify() {
  let vid = read(VID_KEY);
  if (!vid) {
    vid = uid();
    write(VID_KEY, vid);
  }
  const now = Date.now();
  const last = Number(read(LAST_KEY) ?? 0);
  let sid = read(SID_KEY);
  let n = Number(read(VISITS_KEY) ?? 0);
  if (!sid || now - last > VISIT_GAP_MS) {
    sid = uid();
    n += 1;
    write(SID_KEY, sid);
    write(VISITS_KEY, String(n));
  }
  write(LAST_KEY, String(now));
  return { vid, sid, n: Math.max(n, 1) };
}

function utm() {
  const q = new URLSearchParams(location.search);
  const get = (k: string) => q.get(`utm_${k}`)?.slice(0, 60) || undefined;
  return { source: get("source"), medium: get("medium"), campaign: get("campaign") };
}

/**
 * What a scripted browser gives away that a person's doesn't: a window with no
 * size, no languages, or a "Headless" brand. Sent along so the dashboard can
 * leave the visit out (lib/analytics/bots.ts).
 */
function automationHints() {
  const hints: string[] = [];
  // In-app browsers on phones (Instagram, Facebook) can report a window of no
  // size too, so this only counts on a desktop with no touch.
  const touch = navigator.maxTouchPoints > 0 || /iPhone|iPad|Android/.test(navigator.userAgent);
  if (!touch && window.outerWidth === 0 && window.outerHeight === 0) hints.push("no-window");
  if (navigator.languages && navigator.languages.length === 0) hints.push("no-languages");
  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands;
  if (brands?.some((b) => /headless/i.test(b.brand))) hints.push("headless-brand");
  return hints;
}

function docHeight() {
  return Math.max(document.documentElement.scrollHeight, window.innerHeight);
}

const round3 = (v: number) => Math.round(v * 1000) / 1000;

/** The last h1–h3 above the middle of the window. */
function headingInView() {
  const mid = window.scrollY + window.innerHeight / 2;
  let found = "";
  document.querySelectorAll("h1, h2, h3").forEach((el) => {
    const top = el.getBoundingClientRect().top + window.scrollY;
    const text = (el.textContent ?? "").replace(/\s+/g, " ").trim();
    if (top <= mid && text) found = text.slice(0, 60);
  });
  return found || undefined;
}

function fileName(src: string) {
  try {
    const name = new URL(src, location.href).pathname.split("/").pop() ?? "";
    return decodeURIComponent(name).replace(/\.[a-z0-9]+$/i, "");
  } catch {
    return "";
  }
}

/** An element in a few words: what it is and what it says or shows. */
function describe(el: Element) {
  const own = el.getAttribute("data-aoi");
  if (own) return own.slice(0, 50);
  const tag = el.tagName.toLowerCase();
  // A link is named by where it goes: its text is often rolling type, drawn
  // twice over (RollingText), which reads as "workwork".
  if (el instanceof HTMLAnchorElement && el.href) {
    const url = new URL(el.href, location.href);
    if (url.protocol === "mailto:") return "link: email";
    if (url.protocol === "tel:") return "link: phone";
    return `link: ${url.host === location.host ? url.pathname : url.host.replace(/^www\./, "")}`;
  }
  if (el instanceof HTMLImageElement) {
    const alt = el.alt.trim();
    return `img: ${(GENERIC_ALT.test(alt) ? fileName(el.currentSrc || el.src) : alt).slice(0, 40)}`;
  }
  if (el instanceof HTMLVideoElement) return `video: ${fileName(el.currentSrc || el.poster).slice(0, 40)}`;
  if (!el.matches(AOI) && el.matches(REGION)) {
    const heading = el.querySelector("h1, h2, h3")?.textContent?.replace(/\s+/g, " ").trim();
    return heading ? `${tag}: ${heading.slice(0, 40)}` : el.id ? `${tag}#${el.id}` : tag;
  }
  const text = el.getAttribute("aria-label") || el.textContent || "";
  let clean = text.replace(/\s+/g, " ").trim();
  const half = clean.length / 2;
  if (Number.isInteger(half) && clean.slice(0, half) === clean.slice(half)) clean = clean.slice(0, half);
  clean = clean.slice(0, 40);
  return clean ? `${tag}: ${clean}` : tag;
}

function aoiAt(x: number, y: number) {
  if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) return null;
  const hit = document.elementFromPoint(x, y);
  return hit?.closest(AOI) ?? hit?.closest(REGION) ?? null;
}

function isDeadClick(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  if (target.closest(INTERACTIVE)) return false;
  if (!target.closest(LOOKS_CLICKABLE)) return false;
  if (getComputedStyle(target).cursor === "pointer") return false;
  // Clicking into text to select it is reading, not frustration.
  return !window.getSelection()?.toString();
}

function supports(type: string) {
  return typeof PerformanceObserver !== "undefined" && PerformanceObserver.supportedEntryTypes?.includes(type);
}

export function Tracker() {
  const path = usePathname();

  useEffect(() => {
    if (!shouldTrack()) return;
    const { vid, sid, n } = identify();
    const isLanding = landing;
    landing = false;

    const page: PageView = {
      id: uid(),
      path,
      t0: Date.now(),
      active: 0,
      maxDepth: 0,
      depth: 0,
      vw: window.innerWidth,
      vh: window.innerHeight,
      docH: docHeight(),
      att: new Array(BANDS).fill(0),
      moves: [],
      clicks: [],
      scrolls: [[0, Math.round(window.scrollY)]],
      gaze: [],
      aoi: [],
      scrollBacks: 0,
      copies: [],
      errors: [],
      vitals: {},
    };
    const aoi = new Map<string, [number, number]>();
    let dirty = true;
    let lastInput = Date.now();
    let lastMove = 0;
    let lastScroll = 0;
    let pointer: { x: number; y: number; at: number } | null = null;
    let touch: { x: number; y: number; at: number } | null = null;
    let gazeScrollY = window.scrollY;
    let peak = window.scrollY;
    const recent: { x: number; y: number; at: number; index: number }[] = [];

    const since = () => Date.now() - page.t0;

    const measure = () => {
      page.vw = window.innerWidth;
      page.vh = window.innerHeight;
      page.docH = docHeight();
      const depth = Math.min(1, (window.scrollY + window.innerHeight) / page.docH);
      page.depth = round3(depth);
      page.maxDepth = Math.max(page.maxDepth, page.depth);
    };

    const beacon = (): Beacon => ({
      sid,
      vid,
      n,
      screen: [window.screen.width, window.screen.height],
      lang: navigator.language,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      ref: document.referrer,
      utm: utm(),
      hints: automationHints(),
      pages: [page],
    });

    // `remeasure` is off once the route has already moved on: the window by
    // then shows the next page, not this one.
    const flush = (closing: boolean, remeasure = true) => {
      if (!dirty) return;
      if (remeasure) {
        measure();
        page.heading = headingInView();
      }
      page.aoi = [...aoi].map(([label, [ms, first]]) => [label, ms, first]);
      dirty = false;
      const body = JSON.stringify(beacon());
      if (closing && navigator.sendBeacon) {
        navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "application/json" }));
      } else {
        fetch(ENDPOINT, {
          method: "POST",
          body,
          headers: { "content-type": "application/json" },
          keepalive: true,
        }).catch(() => {});
      }
    };

    const onInput = () => {
      lastInput = Date.now();
    };
    // LCP is final once the visitor first acts or leaves (as web-vitals has it);
    // later paints are the page changing under them, not loading.
    let stopLcp = () => {};
    const onFirstInput = () => {
      onInput();
      if (page.firstInput === undefined) {
        page.firstInput = since();
        stopLcp();
        dirty = true;
      }
    };

    const onMove = (event: PointerEvent) => {
      onInput();
      if (event.pointerType !== "mouse") return;
      const now = Date.now();
      pointer = { x: event.clientX, y: event.clientY, at: now };
      if (now - lastMove < MOVE_EVERY_MS || page.moves.length >= MAX_MOVES) return;
      lastMove = now;
      page.moves.push([
        round3(event.clientX / window.innerWidth),
        Math.round(event.clientY + window.scrollY),
        since(),
      ]);
      dirty = true;
    };

    const onTouch = (event: TouchEvent) => {
      onFirstInput();
      const t = event.touches[0];
      if (t) touch = { x: t.clientX, y: t.clientY, at: Date.now() };
    };

    const onClick = (event: MouseEvent) => {
      onFirstInput();
      if (page.clicks.length >= MAX_CLICKS) return;
      const now = Date.now();
      const index = page.clicks.length;
      const flags = isDeadClick(event.target) ? DEAD : 0;
      page.clicks.push([
        round3(event.clientX / window.innerWidth),
        Math.round(event.clientY + window.scrollY),
        since(),
        event.target instanceof Element ? describe(event.target.closest(AOI) ?? event.target) : "",
        flags,
      ]);
      // Rage: a burst of clicks on one spot.
      recent.push({ x: event.clientX, y: event.clientY, at: now, index });
      while (recent.length && now - recent[0].at > RAGE_MS) recent.shift();
      const burst = recent.filter((c) => Math.hypot(c.x - event.clientX, c.y - event.clientY) <= RAGE_PX);
      if (burst.length >= RAGE_COUNT) for (const c of burst) page.clicks[c.index][4] |= RAGE;
      dirty = true;
    };

    const onScroll = () => {
      onInput();
      const y = window.scrollY;
      if (y > peak) peak = y;
      else if (peak - y > SCROLL_BACK_PX) {
        page.scrollBacks += 1;
        peak = y;
        dirty = true;
      }
      const now = Date.now();
      if (now - lastScroll < SCROLL_EVERY_MS || page.scrolls.length >= MAX_SCROLLS) return;
      lastScroll = now;
      page.scrolls.push([since(), Math.round(y)]);
      dirty = true;
    };

    const onCopy = () => {
      const text = window.getSelection()?.toString().replace(/\s+/g, " ").trim();
      if (text && page.copies.length < 10) {
        page.copies.push(text.slice(0, 60));
        dirty = true;
      }
    };

    const onError = (event: ErrorEvent | PromiseRejectionEvent) => {
      if (page.errors.length >= 5) return;
      const message =
        event instanceof ErrorEvent ? event.message : String((event.reason as Error)?.message ?? event.reason);
      page.errors.push((message || "Unknown error").slice(0, 100));
      dirty = true;
    };

    // Once a second: count active time, and credit every band of the page
    // that is on screen with that second.
    const tick = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastInput > IDLE_MS) return;
      page.active += 1000;
      write(LAST_KEY, String(Date.now()));
      measure();
      const top = window.scrollY / page.docH;
      const bottom = (window.scrollY + window.innerHeight) / page.docH;
      for (let i = 0; i < BANDS; i++) {
        const from = i / BANDS;
        const to = (i + 1) / BANDS;
        if (to > top && from < bottom) page.att[i] += 1000;
      }
      dirty = true;
    }, 1000);

    // Twice a second: where the eyes most likely are.
    const gazeTick = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastInput > IDLE_MS) return;
      const scrolled = Math.abs(window.scrollY - gazeScrollY);
      gazeScrollY = window.scrollY;
      if (scrolled > SKIM_PX) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      let x: number;
      let y: number;
      let source = GAZE_POINTER;
      if (pointer && now - pointer.at < POINTER_GAZE_MS) {
        ({ x, y } = pointer);
      } else if (touch && now - touch.at < TOUCH_GAZE_MS) {
        ({ x, y } = touch);
      } else {
        source = GAZE_PREDICTED;
        x = vw / 2;
        y = vh * FOCUS_Y;
        const el = aoiAt(x, y);
        if (el) {
          const box = el.getBoundingClientRect();
          x = TEXTUAL.has(el.tagName) ? box.left + Math.min(box.width * 0.3, 240) : box.left + box.width / 2;
          if (box.height < vh * 0.4) y = box.top + box.height / 2;
          x = Math.min(vw - 1, Math.max(0, x));
          y = Math.min(vh - 1, Math.max(0, y));
        }
      }

      if (page.gaze.length < MAX_GAZE) {
        page.gaze.push([round3(x / vw), Math.round(y + window.scrollY), since(), source]);
      }
      const target = aoiAt(x, y);
      if (target) {
        const label = describe(target);
        const seen = aoi.get(label);
        if (seen) seen[0] += GAZE_EVERY_MS;
        else if (aoi.size < MAX_AOI) aoi.set(label, [GAZE_EVERY_MS, since()]);
      }
      dirty = true;
    }, GAZE_EVERY_MS);

    // Web vitals: load paint and server time on the landing page, layout
    // shift and the slowest interaction on every page.
    const observers: PerformanceObserver[] = [];
    const observe = (type: string, onEntries: (list: PerformanceEntryList) => void, extra: object = {}) => {
      if (!supports(type)) return null;
      const po = new PerformanceObserver((list) => {
        onEntries(list.getEntries());
        dirty = true;
      });
      try {
        po.observe({ type, buffered: isLanding, ...extra } as PerformanceObserverInit);
        observers.push(po);
        return po;
      } catch {
        return null;
      }
    };
    if (isLanding) {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      if (nav) page.vitals.ttfb = Math.round(nav.responseStart);
      const lcp = observe("largest-contentful-paint", (list) => {
        const last = list[list.length - 1];
        if (last) page.vitals.lcp = Math.round(last.startTime);
      });
      stopLcp = () => lcp?.disconnect();
    }
    observe("layout-shift", (list) => {
      for (const entry of list as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
        if (!entry.hadRecentInput) page.vitals.cls = round3((page.vitals.cls ?? 0) + entry.value);
      }
    });
    observe(
      "event",
      (list) => {
        for (const entry of list as (PerformanceEntry & { interactionId?: number })[]) {
          if (entry.interactionId) page.vitals.inp = Math.max(page.vitals.inp ?? 0, Math.round(entry.duration));
        }
      },
      { durationThreshold: 40 },
    );

    const flusher = window.setInterval(() => flush(false), FLUSH_MS);
    const onHide = () => {
      if (document.visibilityState !== "hidden") return;
      stopLcp();
      flush(true);
    };
    const onPageHide = () => flush(true);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onFirstInput, { passive: true });
    window.addEventListener("click", onClick, true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onFirstInput, { passive: true });
    window.addEventListener("keydown", onFirstInput);
    window.addEventListener("touchstart", onTouch, { passive: true });
    document.addEventListener("copy", onCopy);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onError);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);
    // Counted as soon as it opens, so a visit that bounces still shows up.
    const first = window.setTimeout(() => flush(false), 1500);

    return () => {
      // Moving to another page of the site: this one is done.
      flush(true, false);
      window.clearTimeout(first);
      window.clearInterval(tick);
      window.clearInterval(gazeTick);
      window.clearInterval(flusher);
      for (const po of observers) po.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onFirstInput);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onFirstInput);
      window.removeEventListener("keydown", onFirstInput);
      window.removeEventListener("touchstart", onTouch);
      document.removeEventListener("copy", onCopy);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onError);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [path]);

  return null;
}
