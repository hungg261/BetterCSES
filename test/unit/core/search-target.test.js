import { describe, expect, it } from "vitest";
import { resolveSearchTarget } from "../../../src/core/search-target.js";

describe("resolveSearchTarget", () => {
    it.each(["", " ", "\t\n"])("returns null for the blank query %j", (query) => {
        expect(resolveSearchTarget(query)).toBeNull();
    });

    it.each(["http://a.test", "https://cses.fi/problemset/task/1068"])("keeps the link %s", (link) => {
        expect(resolveSearchTarget(`  ${link} `)).toBe(link);
    });

    it("turns a number into a task link", () => {
        expect(resolveSearchTarget(" 1068 ")).toBe("https://cses.fi/problemset/task/1068");
    });

    it.each(["1068a", "-5", "10 68", "ftp://a.test", "javascript:alert(1)"])("searches for %j", (query) => {
        expect(resolveSearchTarget(query)).toBe(
            `https://google.com/search?q=${encodeURIComponent(`site:cses.fi/problemset ${query}`)}&btnI=1`
        );
    });
});
