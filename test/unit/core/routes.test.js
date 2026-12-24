import { describe, expect, it } from "vitest";
import { findCurrentProblemIndex, getProblemId, getRoutes } from "../../../src/core/routes.js";

const active = (url) =>
    Object.entries(getRoutes(url))
        .filter(([, on]) => on)
        .map(([name]) => name);

describe("getRoutes", () => {
    it.each([
        ["https://cses.fi/problemset/", ["problemList"]],
        ["https://cses.fi/problemset", ["problemList"]],
        ["https://cses.fi/problemset/list/", ["problemList"]],
        ["https://cses.fi/problemset/task/1068", ["problem", "task"]],
        ["https://cses.fi/problemset/view/1068/", ["problem"]],
        ["https://cses.fi/problemset/stats/1068/", ["problem"]],
        ["https://cses.fi/problemset/submit/1068/", ["submit"]],
        ["https://cses.fi/problemset/result/1/", ["sharedCode"]],
        ["https://cses.fi/paste/abc/", ["sharedCode"]],
        ["https://cses.fi/", []],
        ["https://cses.fi/problemset/#topic-1", ["problemList"]],
        ["https://cses.fi/problemset/task/1068#topic-1", ["problem", "task"]],
        ["https://cses.fi/problemset/?next=/task/1", ["problemList"]],
    ])("%s", (url, expected) => {
        expect(active(url)).toEqual(expected);
    });
});

describe("getProblemId", () => {
    it.each(["task", "submit", "view", "stats", "hack", "result"])("reads the ID from a %s path", (kind) => {
        expect(getProblemId(`/problemset/${kind}/1068/`)).toBe("1068");
    });

    it.each(["/", "/problemset/", "/problemset/text/2433", "/problemset/task/", "/paste/abc"])(
        "returns null for %s",
        (pathname) => {
            expect(getProblemId(pathname)).toBeNull();
        }
    );
});

describe("findCurrentProblemIndex", () => {
    const links = [
        { path: "/problemset/task/1068", current: false },
        { path: "/problemset/task/1083", current: false },
    ];

    it("matches the path of the open page", () => {
        expect(findCurrentProblemIndex(links, "/problemset/task/1083/")).toBe(1);
    });

    it("accepts the entry the page marks as current", () => {
        const marked = [links[0], { ...links[1], current: true }];

        expect(findCurrentProblemIndex(marked, "/problemset/stats/1083/")).toBe(1);
    });

    it("returns -1 when nothing matches or there are no links", () => {
        expect(findCurrentProblemIndex(links, "/problemset/task/4000")).toBe(-1);
        expect(findCurrentProblemIndex([], "/problemset/task/1068")).toBe(-1);
    });
});
