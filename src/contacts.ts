import { LocalStorage } from "@raycast/api";
import { normalizeUsername } from "./instagram";

const favoritePrefix = "favorite:";
const recentPrefix = "recent:";
const recentLimit = 10;

type Favorite = { username: string; pinned: boolean };
type Recent = { username: string; openedAt: number };

export async function readContacts() {
  const items = await LocalStorage.allItems();
  const favorites: Favorite[] = [];
  const recents: Recent[] = [];

  for (const [key, value] of Object.entries(items)) {
    const username = key.slice(key.indexOf(":") + 1);
    if (normalizeUsername(username) !== username) continue;

    if (key.startsWith(favoritePrefix) && typeof value === "boolean") {
      favorites.push({ username, pinned: value });
    } else if (
      key.startsWith(recentPrefix) &&
      typeof value === "number" &&
      Number.isFinite(value)
    ) {
      recents.push({ username, openedAt: value });
    }
  }

  favorites.sort(
    (a, b) =>
      Number(b.pinned) - Number(a.pinned) ||
      a.username.localeCompare(b.username),
  );
  recents.sort(
    (a, b) => b.openedAt - a.openedAt || a.username.localeCompare(b.username),
  );

  return { favorites, recents: recents.slice(0, recentLimit) };
}

export async function addFavorite(username: string): Promise<void> {
  const key = favoritePrefix + username;
  if ((await LocalStorage.getItem<boolean>(key)) === undefined) {
    await LocalStorage.setItem(key, false);
  }
}

export function setFavoritePinned(
  username: string,
  pinned: boolean,
): Promise<void> {
  return LocalStorage.setItem(favoritePrefix + username, pinned);
}

export function removeFavorite(username: string): Promise<void> {
  return LocalStorage.removeItem(favoritePrefix + username);
}

export function recordRecent(username: string): Promise<void> {
  return LocalStorage.setItem(recentPrefix + username, Date.now());
}
