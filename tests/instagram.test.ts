import { describe, expect, it } from "vitest";
import {
  dmUrl,
  isValidUsername,
  normalizeUsername,
  profileUrl,
} from "../src/instagram";

describe("normalizeUsername", () => {
  it("accepts plain usernames and strips @", () => {
    expect(normalizeUsername("RaycastHQ")).toBe("raycasthq");
    expect(normalizeUsername("@RaycastHQ")).toBe("raycasthq");
    expect(normalizeUsername("  @@demo.user  ")).toBe("demo.user");
  });

  it("parses profile URLs with query strings and trailing slashes", () => {
    expect(
      normalizeUsername("https://www.instagram.com/demo.user/?igsh=abc"),
    ).toBe("demo.user");
    expect(normalizeUsername("instagram.com/demo.user/")).toBe("demo.user");
    expect(normalizeUsername("https://m.instagram.com/demo.user")).toBe(
      "demo.user",
    );
    expect(normalizeUsername("https://ig.me/m/demo.user")).toBe("demo.user");
  });

  it("rejects reserved Instagram paths and thread URLs", () => {
    expect(normalizeUsername("https://www.instagram.com/direct/inbox/")).toBe(
      undefined,
    );
    expect(
      normalizeUsername("https://www.instagram.com/direct/t/123456789/"),
    ).toBe(undefined);
    expect(normalizeUsername("https://www.instagram.com/p/ABC123/")).toBe(
      undefined,
    );
    expect(normalizeUsername("https://www.instagram.com/reel/ABC123/")).toBe(
      undefined,
    );
    expect(normalizeUsername("https://www.instagram.com/explore/tags/x")).toBe(
      undefined,
    );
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
    expect(
      normalizeUsername("https://www.instagram.com/demo.user/reels/"),
    ).toBe("demo.user");
  });
});

describe("isValidUsername", () => {
  it("mirrors Instagram username rules used by normalizeUsername", () => {
    expect(isValidUsername("ok_user.1")).toBe(true);
    expect(isValidUsername(".bad")).toBe(false);
  });
});

describe("url helpers", () => {
  it("builds public DM and profile deep links", () => {
    expect(dmUrl("demo.user")).toBe("https://ig.me/m/demo.user");
    expect(profileUrl("demo.user")).toBe(
      "https://www.instagram.com/demo.user/",
    );
  });
});
