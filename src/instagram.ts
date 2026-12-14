export const inboxUrl = "https://www.instagram.com/direct/inbox/";
export const usernameHint =
  "Enter a valid Instagram username (1–30 letters, numbers, periods, or underscores) or profile/DM URL.";

const urlPrefixPattern =
  /^(?:https?:\/\/)?(?:(?:www|m)\.)?(?:instagram\.com\/|ig\.me\/m\/)/i;

export function normalizeUsername(
  value: string | undefined,
): string | undefined {
  let candidate = value?.trim();
  if (!candidate) return undefined;

  if (urlPrefixPattern.test(candidate)) {
    candidate = candidate
      .replace(urlPrefixPattern, "")
      .split(/[?#]/, 1)[0]
      .replace(/\/+$/, "");
  }

  candidate = candidate.replace(/^@+/, "").trim();

  if (
    !candidate ||
    !/^[A-Za-z0-9._]{1,30}$/.test(candidate) ||
    candidate.startsWith(".") ||
    candidate.endsWith(".") ||
    candidate.includes("..")
  ) {
    return undefined;
  }

  return candidate.toLowerCase();
}

export function dmUrl(username: string): string {
  return `https://ig.me/m/${username}`;
}

export function profileUrl(username: string): string {
  return `https://www.instagram.com/${username}/`;
}
