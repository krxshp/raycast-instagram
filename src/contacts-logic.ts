import {
  isValidThreadId,
  isValidUsername,
  normalizeUsername,
} from "./instagram";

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

export type RecentKind = "user" | "group";

export type Recent = {
  kind: RecentKind;
  target: string;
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

export function recentStorageKey(kind: RecentKind, target: string): string {
  return `${recentPrefix}${kind}:${target}`;
}

export function parseRecentStorageKey(
  key: string,
): { kind: RecentKind; target: string } | undefined {
  if (!key.startsWith(recentPrefix)) return undefined;
  const rest = key.slice(recentPrefix.length);

  if (rest.startsWith("user:")) {
    const target = rest.slice("user:".length);
    if (normalizeUsername(target) === target) return { kind: "user", target };
    return undefined;
  }

  if (rest.startsWith("group:")) {
    const target = rest.slice("group:".length);
    if (isValidThreadId(target)) return { kind: "group", target };
    return undefined;
  }

  // Legacy keys stored username only.
  if (normalizeUsername(rest) === rest && isValidUsername(rest)) {
    return { kind: "user", target: rest };
  }

  return undefined;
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
    (a, b) =>
      b.openedAt - a.openedAt ||
      a.kind.localeCompare(b.kind) ||
      a.target.localeCompare(b.target),
  );
}

export function trimRecents(recents: Recent[], limit = recentLimit): Recent[] {
  return sortRecents(recents).slice(0, limit);
}

export function staleRecentKeys(
  recents: Recent[],
  limit = recentLimit,
): string[] {
  return sortRecents(recents)
    .slice(limit)
    .map(({ kind, target }) => recentStorageKey(kind, target));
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
  const seenRecents = new Set<string>();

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

    const recent = parseRecentStorageKey(key);
    if (
      recent &&
      typeof value === "number" &&
      Number.isFinite(value) &&
      !seenRecents.has(`${recent.kind}:${recent.target}`)
    ) {
      seenRecents.add(`${recent.kind}:${recent.target}`);
      recents.push({
        kind: recent.kind,
        target: recent.target,
        openedAt: value,
      });
    }
  }

  return {
    favorites: sortFavorites(favorites),
    recents: trimRecents(recents),
  };
}
