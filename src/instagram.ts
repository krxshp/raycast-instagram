export const inboxUrl = "https://www.instagram.com/direct/inbox/";
export const exploreUrl = "https://www.instagram.com/explore/";
export const reelsUrl = "https://www.instagram.com/reels/";

export const usernameHint =
  "Enter a valid Instagram username (1–30 letters, numbers, periods, or underscores) or a profile URL.";

export const threadHint =
  "Paste an Instagram group thread URL (instagram.com/direct/t/…) or a thread ID with 5 to 39 digits.";

export const launchHint = "Enter a saved nickname, @username, profile URL, or group thread URL/ID.";

const instagramHostPattern = /^(?:(?:www|m)\.)?instagram\.com$/i;
const igMeHostPattern = /^(?:www\.)?ig\.me$/i;
const schemelessInstagramUrlPattern = /^(?:(?:www|m)\.)?instagram\.com\/|^(?:www\.)?ig\.me\//i;
const dmPathnamePattern = /^\/m\/([^/]+)\/?$/i;
const threadPathnamePattern = /^\/direct\/t\/(\d+)\/?$/i;

function parseKnownUrl(raw: string): URL | undefined {
  const withScheme = /^https?:\/\//i.test(raw)
    ? raw
    : schemelessInstagramUrlPattern.test(raw)
      ? `https://${raw}`
      : undefined;
  if (!withScheme) return undefined;

  try {
    const parsed = new URL(withScheme);
    if (parsed.username || parsed.password || parsed.port) return undefined;
    return parsed;
  } catch {
    return undefined;
  }
}

function extractProfileSegment(pathname: string): string | undefined {
  const stripped = /^\/_u\//i.test(pathname) ? pathname.slice(4) : pathname.slice(1);
  if (!stripped || stripped.startsWith("/")) return undefined;
  const segment = stripped.split("/")[0];
  if (!segment || reservedFirstSegments.has(segment.toLowerCase())) {
    return undefined;
  }
  return segment;
}

/** Paths that are Instagram product pages, not profile usernames. */
const reservedFirstSegments = new Set([
  "_u", // A missing username after /_u/ must never open a DM to the prefix itself.
  "about",
  "accounts",
  "acl",
  "api",
  "challenge",
  "developer",
  "direct",
  "directory",
  "emails",
  "explore",
  "graphql",
  "legal",
  "lite",
  "live",
  "nametag",
  "oauth",
  "p",
  "privacy",
  "reel",
  "reels",
  "share",
  "stories",
  "tv",
  "web",
]);

export function isValidUsername(candidate: string): boolean {
  return (
    /^[A-Za-z0-9._]{1,30}$/.test(candidate) &&
    !candidate.startsWith(".") &&
    !candidate.endsWith(".") &&
    !candidate.includes("..")
  );
}

export function isValidThreadId(candidate: string): boolean {
  return /^\d{5,39}$/.test(candidate);
}

export function normalizeUsername(value: string | undefined): string | undefined {
  const raw = value?.trim();
  if (!raw) return undefined;

  const parsed = parseKnownUrl(raw);
  if (parsed) {
    let candidate: string | undefined;
    if (instagramHostPattern.test(parsed.hostname)) {
      candidate = extractProfileSegment(parsed.pathname);
    } else if (igMeHostPattern.test(parsed.hostname)) {
      candidate = parsed.pathname.match(dmPathnamePattern)?.[1];
    }
    return candidate && isValidUsername(candidate) ? candidate.toLowerCase() : undefined;
  }

  const username = raw.replace(/^@+/, "").trim();
  return isValidUsername(username) ? username.toLowerCase() : undefined;
}

export function normalizeThreadId(value: string | undefined): string | undefined {
  const raw = value?.trim();
  if (!raw) return undefined;

  const parsed = parseKnownUrl(raw);
  if (parsed) {
    if (!instagramHostPattern.test(parsed.hostname)) return undefined;
    const candidate = parsed.pathname.match(threadPathnamePattern)?.[1];
    return candidate && isValidThreadId(candidate) ? candidate : undefined;
  }

  const candidate = raw.replace(/^#/, "");
  if (!isValidThreadId(candidate)) return undefined;
  return candidate;
}

export function dmUrl(username: string): string {
  return `https://ig.me/m/${username}`;
}

export function profileUrl(username: string): string {
  return `https://www.instagram.com/${username}/`;
}

export function threadUrl(threadId: string): string {
  return `https://www.instagram.com/direct/t/${threadId}/`;
}

export type LaunchTarget =
  { kind: "user"; username: string; url: string } | { kind: "group"; threadId: string; url: string };

/** Resolve a typed query to a public Instagram deep link (no nickname lookup). */
export function resolveDirectTarget(value: string | undefined): LaunchTarget | undefined {
  // An explicit @ or profile URL still selects a numeric username.
  const threadId = normalizeThreadId(value);
  if (threadId) {
    return { kind: "group", threadId, url: threadUrl(threadId) };
  }

  const username = normalizeUsername(value);
  if (username) {
    return { kind: "user", username, url: dmUrl(username) };
  }

  return undefined;
}
