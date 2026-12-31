import { beforeEach, describe, expect, it, vi } from "vitest";
import { readBindings, removeBinding, resolveLaunchQuery, setBindingPinned, upsertBinding } from "../src/bindings";
import { dmUrl, threadUrl } from "../src/instagram";

const { items, getItem, setItem, removeItem } = vi.hoisted(() => {
  const items = new Map<string, string>();
  const getItem = vi.fn(async (key: string) => items.get(key));
  const setItem = vi.fn(async (key: string, value: string) => {
    items.set(key, value);
  });
  const removeItem = vi.fn(async (key: string) => {
    items.delete(key);
  });
  return { items, getItem, setItem, removeItem };
});

vi.mock("@raycast/api", () => ({
  LocalStorage: {
    allItems: async () => Object.fromEntries(items),
    getItem,
    removeItem,
    setItem,
  },
}));

beforeEach(() => {
  items.clear();
  getItem.mockReset().mockImplementation(async (key: string) => items.get(key));
  setItem.mockReset().mockImplementation(async (key: string, value: string) => {
    items.set(key, value);
  });
  removeItem.mockReset().mockImplementation(async (key: string) => {
    items.delete(key);
  });
});

const group = {
  nickname: "Design Team",
  kind: "group",
  target: "12345678901",
  pinned: true,
  tag: "Work",
} as const;
const user = { nickname: "Mel", kind: "user", target: "@ig.melody" } as const;
const rename = { ...group, previousNickname: group.nickname, nickname: "New", target: "987654321" };

describe("nickname storage", () => {
  it("saves a 39-digit thread URL and reopens it by nickname", async () => {
    const id = "340282366841710301244276026398105347911";
    const url = threadUrl(id);
    await upsertBinding({ ...group, target: url + "?entry=ig" });
    expect(await resolveLaunchQuery(group.nickname)).toEqual({ kind: "group", threadId: id, url });
  });

  it("prevents duplicate adds and renames after normalization", async () => {
    await upsertBinding(group);
    await upsertBinding(user);
    const before = await readBindings();
    const duplicate = { ...user, nickname: "  DESIGN   team " };
    await expect(upsertBinding(duplicate)).rejects.toThrow(/already in use/);
    await expect(upsertBinding({ ...duplicate, previousNickname: user.nickname })).rejects.toThrow(/already in use/);
    expect(await readBindings()).toEqual(before);
  });

  it("preserves the original nickname if saving a rename fails", async () => {
    const original = await upsertBinding(group);
    setItem.mockRejectedValueOnce(new Error("Write failed"));
    await expect(
      upsertBinding({
        ...group,
        previousNickname: group.nickname,
        nickname: "New",
      }),
    ).rejects.toThrow("Write failed");
    expect(await readBindings()).toEqual([original]);
  });

  it("rolls back a failed rename and permits retry without losing the original target", async () => {
    const original = await upsertBinding(group);
    removeItem.mockRejectedValueOnce(new Error("Delete failed"));
    await expect(upsertBinding(rename)).rejects.toThrow("Delete failed");
    expect(await readBindings()).toEqual([original]);
    const saved = await upsertBinding(rename);
    expect(await readBindings()).toEqual([saved]);
  });

  it("keeps the new shortcut when deleting the old key succeeded before throwing", async () => {
    await upsertBinding(group);
    removeItem.mockImplementationOnce(async (key) => {
      items.delete(key);
      throw new Error("Lost acknowledgment");
    });
    const saved = await upsertBinding(rename);
    expect(await readBindings()).toEqual([saved]);
    expect(removeItem).toHaveBeenCalledOnce();
  });

  it("preserves a concurrent change to the new shortcut instead of rolling it back", async () => {
    await upsertBinding(group);
    removeItem.mockImplementationOnce(async () => {
      items.set("binding:new", JSON.stringify({ kind: "user", target: "other", pinned: false }));
      throw new Error("Delete failed");
    });
    await expect(upsertBinding(rename)).rejects.toThrow(/check both nicknames/i);
    expect((await resolveLaunchQuery("new"))?.url).toBe(dmUrl("other"));
    expect((await resolveLaunchQuery(group.nickname))?.url).toBe(threadUrl(group.target));
  });

  it("reports an incomplete rename when both deletion and rollback fail", async () => {
    await upsertBinding(group);
    removeItem.mockRejectedValueOnce(new Error("Delete failed")).mockRejectedValueOnce(new Error("Rollback failed"));
    await expect(upsertBinding(rename)).rejects.toThrow(/check both nicknames/i);
    expect((await resolveLaunchQuery("new"))?.url).toBe(threadUrl(rename.target));
    expect((await resolveLaunchQuery(group.nickname))?.url).toBe(threadUrl(group.target));
  });

  it("allows edits and carries pins and tags through a successful rename", async () => {
    await upsertBinding(group);
    const edit = {
      previousNickname: group.nickname,
      kind: "group",
      target: "987654321",
    } as const;
    await upsertBinding({ ...edit, nickname: "design team" });
    expect((await resolveLaunchQuery("Design Team"))?.url).toBe(threadUrl(edit.target));
    await upsertBinding({ ...edit, nickname: "New" });
    expect(await readBindings()).toEqual([{ ...group, nickname: "new", target: edit.target }]);
  });

  it("resolves saved numeric nicknames first and honors explicit targets", async () => {
    const id = group.target;
    await upsertBinding({ ...user, nickname: id });
    expect((await resolveLaunchQuery(id))?.url).toBe(dmUrl("ig.melody"));
    expect((await resolveLaunchQuery("#" + id))?.url).toBe(threadUrl(id));
    expect((await resolveLaunchQuery("@" + id))?.url).toBe(dmUrl(id));
  });

  it("serializes concurrent pin and remove writes so a deleted nickname is never resurrected", async () => {
    await upsertBinding(group);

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

    const pinning = setBindingPinned(group.nickname, false);
    await readStarted;
    const removing = removeBinding(group.nickname);
    resumeRead();
    await Promise.all([pinning, removing]);

    expect(await readBindings()).toEqual([]);
  });

  it("keeps a nickname deleted when pin is queued behind an in-flight removal", async () => {
    await upsertBinding(group);

    let resumeRemove!: () => void;
    const pausedRemove = new Promise<void>((resolve) => {
      resumeRemove = resolve;
    });
    const removeStarted = new Promise<void>((resolve) => {
      removeItem.mockImplementationOnce(async (key: string) => {
        resolve();
        await pausedRemove;
        items.delete(key);
      });
    });

    const removing = removeBinding(group.nickname);
    await removeStarted;
    const pinning = setBindingPinned(group.nickname, false);
    resumeRemove();
    await Promise.all([removing, pinning]);

    expect(await readBindings()).toEqual([]);
  });
});
