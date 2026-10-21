import type { Session } from "./types";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pingdom|monitor/i;

export function isBot(ua: string) {
  return !ua || BOT.test(ua);
}

/** Device class, browser and OS from a user-agent string — enough for a chart. */
export function parseUserAgent(
  ua: string,
  screen: [number, number],
): Pick<Session, "device" | "browser" | "os"> {
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && /Mobile\//.test(ua));
  const tablet = ipad || (/Android/.test(ua) && !/Mobile/.test(ua)) || /Tablet/.test(ua);
  const mobile = !tablet && /Mobi|iPhone|iPod|Android/.test(ua);
  // iPadOS reports itself as a Mac; a touch-sized screen gives it away.
  const short = Math.min(screen[0], screen[1]);
  const device = tablet ? "tablet" : mobile || (short > 0 && short < 500) ? "mobile" : "desktop";

  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /SamsungBrowser/.test(ua)
        ? "Samsung Internet"
        : /CriOS|Chrome\//.test(ua)
          ? "Chrome"
          : /FxiOS|Firefox\//.test(ua)
            ? "Firefox"
            : /Safari\//.test(ua)
              ? "Safari"
              : "Other";

  const os = /iPhone|iPad|iPod/.test(ua) || ipad
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Mac OS X|Macintosh/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /CrOS/.test(ua)
            ? "ChromeOS"
            : /Linux/.test(ua)
              ? "Linux"
              : "Other";

  return { device, browser, os };
}
