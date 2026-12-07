export const inboxUrl = "https://www.instagram.com/direct/inbox/";
export const usernameHint =
  "Enter a username with 1–30 letters, numbers, periods, or underscores.";

export function normalizeUsername(
  value: string | undefined,
): string | undefined {
  const username = value?.trim().replace(/^@/, "");
  if (
    !username ||
    !/^[A-Za-z0-9._]{1,30}$/.test(username) ||
    username === "." ||
    username === ".."
  ) {
    return undefined;
  }
  return username.toLowerCase();
}

export function dmUrl(username: string): string {
  return `https://ig.me/m/${username}`;
}

export function profileUrl(username: string): string {
  return `https://www.instagram.com/${username}/`;
}
