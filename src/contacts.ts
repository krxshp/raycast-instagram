import { LocalStorage } from "@raycast/api";
import {
  collectContacts,
  favoritePrefix,
  Favorite,
  FavoriteRecord,
  normalizeAlias,
  normalizeTag,
  parseFavoriteValue,
  parseRecentStorageKey,
  Recent,
  RecentKind,
  recentPrefix,
  recentLimit,
  recentStorageKey,
  serializeFavoriteValue,
  staleRecentKeys,
} from "./contacts-logic";

export type { Favorite, Recent, RecentKind };
export {
  aliasMaxLength,
  contactSearchHaystack,
  matchesContactQuery,
  normalizeAlias,
  normalizeTag,
  tagMaxLength,
} from "./contacts-logic";

async function readFavoriteRecord(
  username: string,
): Promise<FavoriteRecord | undefined> {
  const value = await LocalStorage.getItem(favoritePrefix + username);
  return parseFavoriteValue(value);
}

async function writeFavoriteRecord(
  username: string,
  record: FavoriteRecord,
): Promise<void> {
  await LocalStorage.setItem(
    favoritePrefix + username,
    serializeFavoriteValue(record),
  );
}

export async function readContacts(): Promise<{
  favorites: Favorite[];
  recents: Recent[];
}> {
  const items = await LocalStorage.allItems();
  return collectContacts(items as Record<string, unknown>);
}

export async function addFavorite(
  username: string,
  options: { alias?: string; tag?: string } = {},
): Promise<void> {
  const existing = await readFavoriteRecord(username);
  const alias = normalizeAlias(options.alias) ?? existing?.alias;
  const tag = normalizeTag(options.tag) ?? existing?.tag;

  await writeFavoriteRecord(username, {
    pinned: existing?.pinned ?? false,
    ...(alias ? { alias } : {}),
    ...(tag ? { tag } : {}),
  });
}

export async function updateFavorite(
  username: string,
  updates: { alias?: string; tag?: string; pinned?: boolean },
): Promise<void> {
  const existing = await readFavoriteRecord(username);
  if (!existing) {
    await addFavorite(username, updates);
    if (updates.pinned !== undefined) {
      await setFavoritePinned(username, updates.pinned);
    }
    return;
  }

  const next: FavoriteRecord = {
    pinned: updates.pinned ?? existing.pinned,
  };

  if (updates.alias !== undefined) {
    const alias = normalizeAlias(updates.alias);
    if (alias) next.alias = alias;
  } else if (existing.alias) {
    next.alias = existing.alias;
  }

  if (updates.tag !== undefined) {
    const tag = normalizeTag(updates.tag);
    if (tag) next.tag = tag;
  } else if (existing.tag) {
    next.tag = existing.tag;
  }

  await writeFavoriteRecord(username, next);
}

export async function setFavoritePinned(
  username: string,
  pinned: boolean,
): Promise<void> {
  const existing = (await readFavoriteRecord(username)) ?? { pinned: false };
  await writeFavoriteRecord(username, { ...existing, pinned });
}

export function removeFavorite(username: string): Promise<void> {
  return LocalStorage.removeItem(favoritePrefix + username);
}

export async function recordRecent(
  kind: RecentKind,
  target: string,
): Promise<void> {
  await LocalStorage.setItem(recentStorageKey(kind, target), Date.now());

  if (kind === "user") {
    await LocalStorage.removeItem(recentPrefix + target);
  }

  const items = await LocalStorage.allItems();
  const recents: Recent[] = [];
  for (const [key, value] of Object.entries(items)) {
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    const parsed = parseRecentStorageKey(key);
    if (!parsed) continue;
    recents.push({ ...parsed, openedAt: value });
  }

  const stale = staleRecentKeys(recents, recentLimit);
  if (stale.length === 0) return;

  await Promise.all(stale.map((staleKey) => LocalStorage.removeItem(staleKey)));
}

export async function clearRecents(): Promise<void> {
  const items = await LocalStorage.allItems();
  await Promise.all(
    Object.keys(items)
      .filter((key) => key.startsWith(recentPrefix))
      .map((key) => LocalStorage.removeItem(key)),
  );
}

export async function removeRecent(
  kind: RecentKind,
  target: string,
): Promise<void> {
  await LocalStorage.removeItem(recentStorageKey(kind, target));
  if (kind === "user") {
    await LocalStorage.removeItem(recentPrefix + target);
  }
}
