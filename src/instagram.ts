export const inboxUrl = "https://www.instagram.com/direct/inbox/";
export const usernameHint =
  "Enter a valid Instagram username (1–30 letters, numbers, periods, or underscores) or a profile URL. Thread URLs are not supported.";

const hostPrefixPattern =
  /^(?:https?:\/\/)?(?:(?:www|m)\.)?(?:instagram\.com|ig\.me)\/?/i;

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

export function dmUrl(username: string): string {
  return `https://ig.me/m/${username}`;
}

export function profileUrl(username: string): string {
  return `https://www.instagram.com/${username}/`;
}
