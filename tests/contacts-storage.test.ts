import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  addFavorite,
  clearRecents,
  matchesContactQuery,
  readContacts,
  recordRecent,
  removeFavorite,
  removeRecent,
  setFavoritePinned,
  updateFavorite,
} from "../src/contacts";

const { items, getItem, removeItem } = vi.hoisted(() => {
  const items = new Map<string, string | number | boolean>();
  const getItem = vi.fn(async (key: string) => items.get(key));
  const removeItem = vi.fn(async (key: string) => {
    items.delete(key);
  });
  return { items, getItem, removeItem };
});

vi.mock("@raycast/api", () => ({
  LocalStorage: {
    allItems: async () => Object.fromEntries(items),
    getItem,
    setItem: async (key: string, value: number | string) => {
      items.set(key, value);
    },
    removeItem,
  },
}));

beforeEach(() => {
  items.clear();
  getItem.mockReset().mockImplementation(async (key: string) => items.get(key));
  removeItem.mockReset().mockImplementation(async (key: string) => {
    items.delete(key);
  });
});

it("finds edited favorites by display name and tag and keeps pins when clearing labels", async () => {
  await addFavorite("studio.notes");
  await setFavoritePinned("studio.notes", true);
  await updateFavorite("studio.notes", { alias: "Studio", tag: " work " });
  const [favorite] = (await readContacts()).favorites;
  expect(favorite).toEqual({
    username: "studio.notes",
    alias: "Studio",
    tag: "work",
    pinned: true,
  });
  expect(matchesContactQuery(favorite, "WORK")).toBe(true);
  await updateFavorite("studio.notes", { alias: "", tag: "" });
  expect((await readContacts()).favorites).toEqual([{ username: "studio.notes", pinned: true }]);
});

it("does not recreate a removed favorite from an outdated form or pin action", async () => {
  await expect(updateFavorite("gone", { alias: "Old" })).rejects.toThrow(/removed/);
  await expect(setFavoritePinned("gone", true)).rejects.toThrow(/removed/);
  expect(items.size).toBe(0);
});

it("serializes concurrent pin and remove writes so a deleted favorite is never resurrected", async () => {
  await addFavorite("studio.notes");

  let resumeRead!: () => void;
  const pausedRead = new Promise<void>((resolve) => {
    resumeRead = resolve;
  });
  const readStarted = new Promise<void>((resolve) => {
    getItem.mockImplementationOnce(async (key: string) => {
      resolve();
      await pausedRead;
      return items.get(key);
    });
  });

  const pinning = setFavoritePinned("studio.notes", true);
  await readStarted;
  const removing = removeFavorite("studio.notes");
  resumeRead();
  await Promise.all([pinning, removing]);

  expect((await readContacts()).favorites).toEqual([]);
});

it("rejects a pin queued behind an in-flight favorite removal without recreating it", async () => {
  await addFavorite("studio.notes");
  const { started, resume } = pauseNextRemoval();

  const removing = removeFavorite("studio.notes");
  await started;
  const pinning = setFavoritePinned("studio.notes", true);
  resume();
  await removing;
  await expect(pinning).rejects.toThrow(/removed/);

  expect((await readContacts()).favorites).toEqual([]);
});

function pauseNextRemoval() {
  let resume!: () => void;
  const paused = new Promise<void>((resolve) => {
    resume = resolve;
  });
  const started = new Promise<void>((resolve) => {
    removeItem.mockImplementationOnce(async (key) => {
      resolve();
      await paused;
      items.delete(key);
    });
  });
  return { started, resume };
}

describe("recent storage", () => {
  it("keeps a chat reopened while an older snapshot is pruning it", async () => {
    for (let i = 0; i < 10; i++) items.set(`recent:user:u${i}`, i);
    const { started, resume } = pauseNextRemoval();
    const prune = recordRecent("user", "next");
    await started;
    await recordRecent("user", "u0");
    resume();
    await prune;
    const { recents } = await readContacts();
    expect(recents).toHaveLength(10);
    expect(recents.map((recent) => recent.target)).toEqual(expect.arrayContaining(["next", "u0"]));
  });

  it("keeps one copy when two launches happen in the same millisecond", async () => {
    const clock = vi.spyOn(Date, "now").mockReturnValue(42);
    try {
      await Promise.all([recordRecent("user", "alex"), recordRecent("user", "alex")]);
      expect(items.size).toBe(1);
      expect((await readContacts()).recents).toEqual([{ kind: "user", target: "alex", openedAt: 42 }]);
    } finally {
      clock.mockRestore();
    }
  });

  it("waits for slower deletions before reporting a partial clear and preserves new launches", async () => {
    items.set("recent:user:first", 1);
    items.set("recent:user:second", 2);
    removeItem.mockRejectedValueOnce(new Error("storage unavailable"));
    const { started, resume } = pauseNextRemoval();
    const settled = vi.fn();
    const clearing = clearRecents().catch(settled);
    await started;
    await recordRecent("user", "third");
    expect(settled).not.toHaveBeenCalled();
    resume();
    await clearing;
    expect(settled).toHaveBeenCalledWith(expect.objectContaining({ message: "storage unavailable" }));
    expect((await readContacts()).recents.map((chat) => chat.target)).toEqual(["third", "first"]);
  });

  it("removes every version of a numeric username without deleting the group", async () => {
    await recordRecent("user", "12345");
    items.set("recent:12345", 1);
    items.set("recent:user:12345", 2);
    items.set("recent:group:12345", 3);
    await removeRecent("user", "12345");
    expect([...items.keys()]).toEqual(["recent:group:12345"]);
  });

  it("evicts the actual legacy key so an older chat cannot resurface", async () => {
    items.set("favorite:oldest", true);
    items.set("recent:oldest", 1);
    for (let i = 1; i <= 9; i++) items.set(`recent:user:u${i}`, i + 1);

    await recordRecent("group", "12345");
    expect(items.has("recent:oldest")).toBe(false);
    expect((await readContacts()).recents).toHaveLength(10);

    await removeRecent("group", "12345");
    const { favorites, recents } = await readContacts();
    expect(recents).toHaveLength(9);
    expect(favorites).toEqual([{ username: "oldest", pinned: true }]);
  });

  it("keeps the newer copy of each chat before applying the limit", async () => {
    items.set("recent:alpha", 1);
    items.set("recent:user:alpha", 50);
    items.set("recent:user:beta", 2);
    items.set("recent:beta", 40);
    for (let i = 1; i <= 7; i++) items.set(`recent:user:u${i}`, i + 2);

    await recordRecent("group", "12345");
    expect(items.size).toBe(10);
    expect(items.get("recent:user:alpha")).toBe(50);
    expect(items.get("recent:beta")).toBe(40);
    expect(items.get("recent:user:u1")).toBe(3);

    await recordRecent("user", "beta");
    expect(items.has("recent:beta")).toBe(false);
    expect((await readContacts()).recents.find((chat) => chat.target === "beta")?.openedAt).toBeGreaterThan(40);
    expect((await readContacts()).recents).toHaveLength(10);
  });
});
