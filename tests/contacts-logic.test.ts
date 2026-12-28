import { describe, expect, it } from "vitest";
import {
  collectContacts,
  matchesContactQuery,
  normalizeAlias,
  normalizeTag,
  parseFavoriteValue,
  parseRecentStorageKey,
  recentStorageKey,
  serializeFavoriteValue,
  sortFavorites,
  sortRecents,
  staleRecentKeys,
  trimRecents,
} from "../src/contacts-logic";

describe("favorite value encoding", () => {
  it("migrates legacy boolean favorites", () => {
    expect(parseFavoriteValue(true)).toEqual({ pinned: true });
    expect(parseFavoriteValue(false)).toEqual({ pinned: false });
  });

  it("round-trips JSON favorites with alias and tag", () => {
    const encoded = serializeFavoriteValue({
      pinned: true,
      alias: "  Design Lead  ",
      tag: " Work ",
    });
    expect(JSON.parse(encoded)).toEqual({
      pinned: true,
      alias: "Design Lead",
      tag: "Work",
    });
    expect(parseFavoriteValue(encoded)).toEqual({
      pinned: true,
      alias: "Design Lead",
      tag: "Work",
    });
  });

  it("drops empty alias/tag and rejects bad payloads", () => {
    expect(serializeFavoriteValue({ pinned: false, alias: "   " })).toBe(
      JSON.stringify({ pinned: false }),
    );
    expect(parseFavoriteValue("{not-json")).toBe(undefined);
    expect(parseFavoriteValue({ pinned: true })).toBe(undefined);
    expect(parseFavoriteValue(12)).toBe(undefined);
  });
});

describe("alias and tag normalization", () => {
  it("trims and enforces length limits", () => {
    expect(normalizeAlias("  Mom  ")).toBe("Mom");
    expect(normalizeAlias("")).toBe(undefined);
    expect(normalizeAlias("x".repeat(41))).toBe(undefined);
    expect(normalizeTag(" Family ")).toBe("Family");
    expect(normalizeTag("x".repeat(25))).toBe(undefined);
  });
});

describe("sorting and recent trimming", () => {
  it("pins favorites first then sorts by username", () => {
    expect(
      sortFavorites([
        { username: "zeta", pinned: false },
        { username: "alpha", pinned: true },
        { username: "beta", pinned: false },
        { username: "gamma", pinned: true },
      ]).map((item) => item.username),
    ).toEqual(["alpha", "gamma", "beta", "zeta"]);
  });

  it("keeps the newest recents for users and groups", () => {
    const recents = [
      ...Array.from({ length: 8 }, (_, index) => ({
        kind: "user" as const,
        target: `user${index}`,
        openedAt: index,
      })),
      ...Array.from({ length: 4 }, (_, index) => ({
        kind: "group" as const,
        target: `${10000 + index}`,
        openedAt: 20 + index,
      })),
    ];

    expect(trimRecents(recents)).toHaveLength(10);
    expect(staleRecentKeys(recents)).toEqual([
      recentStorageKey("user", "user1"),
      recentStorageKey("user", "user0"),
    ]);
    expect(
      sortRecents(recents.slice(0, 2)).map((item) => item.openedAt),
    ).toEqual([1, 0]);
  });
});

describe("collectContacts", () => {
  it("reads mixed favorites and user/group recents including legacy keys", () => {
    const { favorites, recents } = collectContacts({
      "favorite:alpha": true,
      "favorite:beta": JSON.stringify({
        pinned: false,
        alias: "Beta Alias",
        tag: "Work",
      }),
      "favorite:..bad": true,
      "recent:user:alpha": 200,
      "recent:group:12345678901": 150,
      "recent:gamma": 100,
      "recent:not a user": 50,
      unrelated: "skip",
    });

    expect(favorites).toEqual([
      { username: "alpha", pinned: true },
      {
        username: "beta",
        pinned: false,
        alias: "Beta Alias",
        tag: "Work",
      },
    ]);
    expect(recents).toEqual([
      { kind: "user", target: "alpha", openedAt: 200 },
      { kind: "group", target: "12345678901", openedAt: 150 },
      { kind: "user", target: "gamma", openedAt: 100 },
    ]);
  });
});

describe("recent storage keys", () => {
  it("parses typed and legacy recent keys", () => {
    expect(parseRecentStorageKey("recent:user:demo.user")).toEqual({
      kind: "user",
      target: "demo.user",
    });
    expect(parseRecentStorageKey("recent:group:12345678901")).toEqual({
      kind: "group",
      target: "12345678901",
    });
    expect(parseRecentStorageKey("recent:demo.user")).toEqual({
      kind: "user",
      target: "demo.user",
    });
    expect(parseRecentStorageKey("recent:group:nope")).toBe(undefined);
  });
});

describe("matchesContactQuery", () => {
  const contact = {
    username: "demo.user",
    alias: "Design Lead",
    tag: "Work",
  };

  it("matches username, alias, and tag", () => {
    expect(matchesContactQuery(contact, "")).toBe(true);
    expect(matchesContactQuery(contact, "demo")).toBe(true);
    expect(matchesContactQuery(contact, "@DEMO.USER")).toBe(true);
    expect(matchesContactQuery(contact, "lead")).toBe(true);
    expect(matchesContactQuery(contact, "work")).toBe(true);
    expect(matchesContactQuery(contact, "missing")).toBe(false);
  });
});
