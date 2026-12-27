import { isValidUsername, normalizeUsername } from "./instagram";

export const favoritePrefix = "favorite:";
export const recentPrefix = "recent:";
export const recentLimit = 10;
export const aliasMaxLength = 40;
export const tagMaxLength = 24;

export type Favorite = {
  username: string;
  pinned: boolean;
  alias?: string;
  tag?: string;
};

export type Recent = {
  username: string;
  openedAt: number;
};

export type FavoriteRecord = {
  pinned: boolean;
  alias?: string;
  tag?: string;
};

export function normalizeAlias(value: string | undefined): string | undefined {
  const alias = value?.trim().replace(/\s+/g, " ");
  if (!alias || alias.length > aliasMaxLength) return undefined;
  return alias;
}

export function normalizeTag(value: string | undefined): string | undefined {
  const tag = value?.trim().replace(/\s+/g, " ");
  if (!tag || tag.length > tagMaxLength) return undefined;
  return tag;
}

export function parseFavoriteValue(value: unknown): FavoriteRecord | undefined {
  if (typeof value === "boolean") {
    return { pinned: value };
  }

  if (typeof value !== "string") return undefined;

  try {
    const parsed = JSON.parse(value) as {
      pinned?: unknown;
      alias?: unknown;
      tag?: unknown;
    };
    if (typeof parsed?.pinned !== "boolean") return undefined;

    const alias =
      typeof parsed.alias === "string"
        ? normalizeAlias(parsed.alias)
        : undefined;
    const tag =
      typeof parsed.tag === "string" ? normalizeTag(parsed.tag) : undefined;

    return {
      pinned: parsed.pinned,
      ...(alias ? { alias } : {}),
      ...(tag ? { tag } : {}),
    };
  } catch {
    return undefined;
  }
}

export function serializeFavoriteValue(record: FavoriteRecord): string {
  const payload: FavoriteRecord = { pinned: record.pinned };
  const alias = normalizeAlias(record.alias);
  const tag = normalizeTag(record.tag);
  if (alias) payload.alias = alias;
  if (tag) payload.tag = tag;
  return JSON.stringify(payload);
}

export function usernameFromStorageKey(
  key: string,
  prefix: string,
): string | undefined {
  if (!key.startsWith(prefix)) return undefined;
  const username = key.slice(prefix.length);
  if (!username || normalizeUsername(username) !== username) return undefined;
  if (!isValidUsername(username)) return undefined;
  return username;
}

export function sortFavorites(favorites: Favorite[]): Favorite[] {
  return [...favorites].sort(
    (a, b) =>
      Number(b.pinned) - Number(a.pinned) ||
      a.username.localeCompare(b.username),
  );
}

export function sortRecents(recents: Recent[]): Recent[] {
  return [...recents].sort(
    (a, b) => b.openedAt - a.openedAt || a.username.localeCompare(b.username),
  );
}

export function trimRecents(recents: Recent[], limit = recentLimit): Recent[] {
  return sortRecents(recents).slice(0, limit);
}

export function staleRecentUsernames(
  recents: Recent[],
  limit = recentLimit,
): string[] {
  return sortRecents(recents)
    .slice(limit)
    .map(({ username }) => username);
}

export function contactSearchHaystack(contact: {
  username: string;
  alias?: string;
  tag?: string;
}): string[] {
  const terms = [contact.username, `@${contact.username}`];
  if (contact.alias) terms.push(contact.alias);
  if (contact.tag) terms.push(contact.tag);
  return terms;
}

export function matchesContactQuery(
  contact: { username: string; alias?: string; tag?: string },
  query: string,
): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return contactSearchHaystack(contact).some((term) =>
    term.toLowerCase().includes(needle),
  );
}

export function collectContacts(items: Record<string, unknown>): {
  favorites: Favorite[];
  recents: Recent[];
} {
  const favorites: Favorite[] = [];
  const recents: Recent[] = [];

  for (const [key, value] of Object.entries(items)) {
    const favoriteUsername = usernameFromStorageKey(key, favoritePrefix);
    if (favoriteUsername) {
      const record = parseFavoriteValue(value);
      if (!record) continue;
      favorites.push({
        username: favoriteUsername,
        pinned: record.pinned,
        ...(record.alias ? { alias: record.alias } : {}),
        ...(record.tag ? { tag: record.tag } : {}),
      });
      continue;
    }

    const recentUsername = usernameFromStorageKey(key, recentPrefix);
    if (recentUsername && typeof value === "number" && Number.isFinite(value)) {
      recents.push({ username: recentUsername, openedAt: value });
    }
  }

  return {
    favorites: sortFavorites(favorites),
    recents: trimRecents(recents),
  };
}
