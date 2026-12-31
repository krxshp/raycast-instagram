import { describe, expect, it } from "vitest";
import {
  dmUrl,
  isValidThreadId,
  isValidUsername,
  normalizeThreadId,
  normalizeUsername,
  profileUrl,
  resolveDirectTarget,
  threadUrl,
} from "../src/instagram";

describe("normalizeUsername", () => {
  it("accepts plain usernames and strips @", () => {
    expect(normalizeUsername("RaycastHQ")).toBe("raycasthq");
    expect(normalizeUsername("@RaycastHQ")).toBe("raycasthq");
    expect(normalizeUsername("  @@demo.user  ")).toBe("demo.user");
  });

  it("parses profile URLs with query strings and trailing slashes", () => {
    expect(normalizeUsername("https://www.instagram.com/demo.user/?igsh=abc")).toBe("demo.user");
    expect(normalizeUsername("instagram.com/demo.user/")).toBe("demo.user");
    expect(normalizeUsername("https://m.instagram.com/demo.user")).toBe("demo.user");
    expect(normalizeUsername("https://ig.me/m/demo.user")).toBe("demo.user");
  });

  it("skips the _u profile prefix only on Instagram URLs", () => {
    for (const link of [
      "https://instagram.com/_u/alice/",
      "https://www.instagram.com/_u/ALICE?igsh=abc",
      "https://m.instagram.com/_u/Alice/#profile",
      "instagram.com/_u/alice",
    ]) {
      expect(normalizeUsername(link)).toBe("alice");
      expect(resolveDirectTarget(link)).toEqual({ kind: "user", username: "alice", url: dmUrl("alice") });
    }
    expect(normalizeUsername("instagram.com/_u/0012345")).toBe("0012345");
    expect(normalizeUsername("instagram.com/_user/")).toBe("_user");
    for (const query of ["_u", "@_u", "https://ig.me/m/_u"]) expect(normalizeUsername(query)).toBe("_u");
  });

  it("never falls back to _u when the profile is missing or invalid", () => {
    for (const path of ["_u", "_u/", "_u/?igsh=abc", "_u//alice", "_u/bad..name", "_u/direct/t/12345"]) {
      expect(resolveDirectTarget(`https://instagram.com/${path}`)).toBeUndefined();
    }
  });

  it("keeps usernames intact when they resemble hosts or routes", () => {
    for (const name of ["ig.melody", "instagram.company", "m", "p"]) {
      expect(normalizeUsername(name)).toBe(name);
      expect(normalizeUsername(dmUrl(name))).toBe(name);
    }
    expect(normalizeUsername("https://www.instagram.com/m/")).toBe("m");
  });

  it("rejects unrelated hosts and malformed links", () => {
    for (const link of [
      "https://instagram.comexample.org/user",
      "instagram.com.example.org/direct/t/1234567890/",
      "https://ig.meexample.org/m/user",
      "https://instagram.com@other.example/user",
      "https://ig.me/m/",
      "https://instagram.com/direct/t/1234567890/extra",
    ]) {
      expect(resolveDirectTarget(link)).toBeUndefined();
    }
  });

  it("rejects reserved Instagram paths for username extraction", () => {
    expect(normalizeUsername("https://www.instagram.com/direct/inbox/")).toBe(undefined);
    expect(normalizeUsername("https://www.instagram.com/p/ABC123/")).toBe(undefined);
    expect(normalizeUsername("https://www.instagram.com/reel/ABC123/")).toBe(undefined);
    expect(normalizeUsername("https://www.instagram.com/explore/tags/x")).toBe(undefined);
  });

  it("rejects invalid usernames", () => {
    expect(normalizeUsername("")).toBe(undefined);
    expect(normalizeUsername("   ")).toBe(undefined);
    expect(normalizeUsername(".leading")).toBe(undefined);
    expect(normalizeUsername("trailing.")).toBe(undefined);
    expect(normalizeUsername("has..dots")).toBe(undefined);
    expect(normalizeUsername("has space")).toBe(undefined);
    expect(normalizeUsername("a".repeat(31))).toBe(undefined);
    expect(normalizeUsername("bad/name")).toBe(undefined);
  });

  it("takes the first path segment for profile subpaths", () => {
    expect(normalizeUsername("https://www.instagram.com/demo.user/reels/")).toBe("demo.user");
  });

  it("normalizes dot segments in URL pathnames before extracting usernames", () => {
    expect(normalizeUsername("https://instagram.com/alice/../bob/")).toBe("bob");
    expect(normalizeUsername("instagram.com/alice/../bob/reels/")).toBe("bob");
    expect(normalizeUsername("https://www.instagram.com/./bob/")).toBe("bob");
    expect(normalizeUsername("https://instagram.com/_u/../bob/")).toBe("bob");
    expect(normalizeUsername("https://instagram.com/_u/alice/../bob/")).toBe("bob");
    expect(normalizeUsername("https://instagram.com/alice/../_u/bob/")).toBe("bob");
    expect(normalizeUsername("https://ig.me/m/alice/../bob")).toBe("bob");

    for (const link of [
      "https://instagram.com/alice/../explore/",
      "https://instagram.com/alice/../_u/",
      "https://instagram.com/alice/..",
      "https://instagram.com/_u/alice/..",
    ]) {
      expect(normalizeUsername(link)).toBeUndefined();
      expect(resolveDirectTarget(link)).toBeUndefined();
    }

    expect(resolveDirectTarget("https://instagram.com/alice/../direct/t/1234567890/")).toEqual({
      kind: "group",
      threadId: "1234567890",
      url: threadUrl("1234567890"),
    });
  });
});

describe("normalizeThreadId", () => {
  it("parses group thread URLs and bare IDs", () => {
    expect(normalizeThreadId("https://www.instagram.com/direct/t/123456789012345/")).toBe("123456789012345");
    expect(normalizeThreadId("https://www.instagram.com/direct/t/9876543210/?entry=ig")).toBe("9876543210");
    expect(normalizeThreadId("123456789012345")).toBe("123456789012345");
  });

  it("opens 39-digit thread links and IDs without losing digits", () => {
    const id = "340282366841710301244276026398105347911";
    const url = `https://www.instagram.com/direct/t/${id}/`;
    for (const query of [url, url + "?entry=ig", id, "#" + id]) {
      expect(normalizeThreadId(query)).toBe(id);
      expect(resolveDirectTarget(query)).toEqual({ kind: "group", threadId: id, url });
    }
  });

  it("rejects malformed, short and overlong thread IDs", () => {
    for (const id of ["1234", "1".repeat(40), "12345x", "12345/extra"]) {
      expect(normalizeThreadId(id)).toBeUndefined();
      expect(resolveDirectTarget(threadUrl(id))).toBeUndefined();
    }
  });

  it("rejects non-thread values", () => {
    expect(normalizeThreadId("demo.user")).toBe(undefined);
    expect(normalizeThreadId("https://www.instagram.com/demo.user/")).toBe(undefined);
    expect(normalizeThreadId("12")).toBe(undefined);
    expect(normalizeThreadId("")).toBe(undefined);
  });
});

describe("resolveDirectTarget", () => {
  it("treats bare and # IDs as threads while preserving explicit numeric usernames", () => {
    const id = "00123456789012345678";
    for (const query of [id, "#" + id, threadUrl(id)]) {
      expect(resolveDirectTarget(query)).toEqual({
        kind: "group",
        threadId: id,
        url: threadUrl(id),
      });
    }
    for (const query of ["@" + id, profileUrl(id), dmUrl(id)]) {
      expect(resolveDirectTarget(query)).toEqual({
        kind: "user",
        username: id,
        url: dmUrl(id),
      });
    }
  });

  it("opens DMs for usernames and threads for group IDs", () => {
    expect(resolveDirectTarget("@demo.user")).toEqual({
      kind: "user",
      username: "demo.user",
      url: "https://ig.me/m/demo.user",
    });
    expect(resolveDirectTarget("https://www.instagram.com/direct/t/12345678901/")).toEqual({
      kind: "group",
      threadId: "12345678901",
      url: "https://www.instagram.com/direct/t/12345678901/",
    });
  });
});

describe("validators and url helpers", () => {
  it("checks username and thread id rules", () => {
    expect(isValidUsername("ok_user.1")).toBe(true);
    expect(isValidUsername(".bad")).toBe(false);
    expect(isValidThreadId("12345")).toBe(true);
    expect(isValidThreadId("abc")).toBe(false);
  });

  it("builds public deep links", () => {
    expect(dmUrl("demo.user")).toBe("https://ig.me/m/demo.user");
    expect(profileUrl("demo.user")).toBe("https://www.instagram.com/demo.user/");
    expect(threadUrl("12345678901")).toBe("https://www.instagram.com/direct/t/12345678901/");
  });
});
