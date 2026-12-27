import { describe, expect, it } from "vitest";
import {
  collectContacts,
  matchesContactQuery,
  normalizeAlias,
  normalizeTag,
  parseFavoriteValue,
  serializeFavoriteValue,
  sortFavorites,
  sortRecents,
  staleRecentUsernames,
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

  it("keeps the newest recents and reports stale usernames", () => {
    const recents = Array.from({ length: 12 }, (_, index) => ({
      username: `user${index}`,
      openedAt: index,
    }));

    expect(trimRecents(recents).map((item) => item.username)).toEqual([
      "user11",
      "user10",
      "user9",
      "user8",
      "user7",
      "user6",
      "user5",
      "user4",
      "user3",
      "user2",
    ]);
    expect(staleRecentUsernames(recents)).toEqual(["user1", "user0"]);
    expect(
      sortRecents(recents.slice(0, 2)).map((item) => item.openedAt),
    ).toEqual([1, 0]);
  });
});

describe("collectContacts", () => {
  it("reads mixed legacy and JSON favorites plus recents", () => {
    const { favorites, recents } = collectContacts({
      "favorite:alpha": true,
      "favorite:beta": JSON.stringify({
        pinned: false,
        alias: "Beta Alias",
        tag: "Work",
      }),
      "favorite:..bad": true,
      "recent:alpha": 200,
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
      { username: "alpha", openedAt: 200 },
      { username: "gamma", openedAt: 100 },
    ]);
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
