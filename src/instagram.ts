export const inboxUrl = "https://www.instagram.com/direct/inbox/";
export const exploreUrl = "https://www.instagram.com/explore/";
export const reelsUrl = "https://www.instagram.com/reels/";

export const usernameHint =
  "Enter a valid Instagram username (1–30 letters, numbers, periods, or underscores) or a profile URL.";

export const threadHint =
  "Paste an Instagram group thread URL (instagram.com/direct/t/…) or a numeric thread ID.";

export const launchHint =
  "Enter a saved nickname, @username, profile URL, or group thread URL/ID.";

const hostPrefixPattern =
  /^(?:https?:\/\/)?(?:(?:www|m)\.)?(?:instagram\.com|ig\.me)\/?/i;

const threadPathPattern =
  /^(?:https?:\/\/)?(?:(?:www|m)\.)?instagram\.com\/direct\/t\/([^/?#]+)/i;

/** Paths that are Instagram product pages, not profile usernames. */
const reservedFirstSegments = new Set([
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
  return /^\d{5,32}$/.test(candidate);
}

function extractPathCandidate(value: string): string | undefined {
  let remainder = value.trim();
  if (!remainder) return undefined;

  if (!hostPrefixPattern.test(remainder)) {
    return remainder.replace(/^@+/, "").trim() || undefined;
  }

  remainder = remainder.replace(hostPrefixPattern, "");

  // ig.me/m/<username>
  if (/^m\//i.test(remainder)) {
    remainder = remainder.replace(/^m\//i, "");
  }

  const path = remainder.split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, "");
  if (!path) return undefined;

  const segments = path.split("/").filter(Boolean);
  if (segments.length === 0) return undefined;

  const first = segments[0].toLowerCase();
  if (reservedFirstSegments.has(first)) {
    return undefined;
  }

  return segments[0];
}

export function normalizeUsername(
  value: string | undefined,
): string | undefined {
  const candidate = extractPathCandidate(value ?? "");
  if (!candidate) return undefined;

  const cleaned = candidate.replace(/^@+/, "").trim();
  if (!cleaned || !isValidUsername(cleaned)) return undefined;

  return cleaned.toLowerCase();
}

export function normalizeThreadId(
  value: string | undefined,
): string | undefined {
  const raw = value?.trim();
  if (!raw) return undefined;

  const fromUrl = raw.match(threadPathPattern)?.[1]?.replace(/\/+$/, "");
  const candidate = (fromUrl ?? raw.replace(/^#+/, "")).trim();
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
  | { kind: "user"; username: string; url: string }
  | { kind: "group"; threadId: string; url: string };

/** Resolve a typed query to a public Instagram deep link (no nickname lookup). */
export function resolveDirectTarget(
  value: string | undefined,
): LaunchTarget | undefined {
  const username = normalizeUsername(value);
  if (username) {
    return { kind: "user", username, url: dmUrl(username) };
  }

  const threadId = normalizeThreadId(value);
  if (threadId) {
    return { kind: "group", threadId, url: threadUrl(threadId) };
  }

  return undefined;
}
