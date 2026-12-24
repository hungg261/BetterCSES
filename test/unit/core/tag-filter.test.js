import { describe, expect, it } from "vitest";
import {
    collectTags,
    excludeSolvedProblems,
    filterByTags,
    formatProblemCount,
    formatRandomPrompt,
    pickRandom,
} from "../../../src/core/tag-filter.js";

const problems = [
    { id: "1", solved: true, tags: ["math", "dp"] },
    { id: "2", solved: false, tags: ["dp"] },
    { id: "3", solved: false, tags: [] },
];
const ids = (list) => list.map((p) => p.id);

describe("excludeSolvedProblems", () => {
    it("removes solved problems only when asked", () => {
        expect(ids(excludeSolvedProblems(problems, true))).toEqual(["2", "3"]);
        expect(excludeSolvedProblems(problems, false)).toBe(problems);
    });
});

describe("filterByTags", () => {
    it("returns everything without a selection", () => {
        expect(filterByTags(problems, new Set())).toBe(problems);
    });

    it("requires every selected tag", () => {
        expect(ids(filterByTags(problems, new Set(["dp"])))).toEqual(["1", "2"]);
        expect(ids(filterByTags(problems, new Set(["dp", "math"])))).toEqual(["1"]);
        expect(ids(filterByTags(problems, new Set(["graphs"])))).toEqual([]);
    });
});

describe("collectTags", () => {
    it("lists each tag once, alphabetically", () => {
        expect(collectTags([...problems, { tags: ["2-sat"] }])).toEqual(["2-sat", "dp", "math"]);
    });

    it("is empty without problems", () => {
        expect(collectTags([])).toEqual([]);
    });
});

describe("pickRandom", () => {
    it.each([
        [0, "a"],
        [0.5, "b"],
        [0.999999, "c"],
    ])("maps %f onto the list", (value, expected) => {
        expect(pickRandom(["a", "b", "c"], () => value)).toBe(expected);
    });
});

describe("messages", () => {
    it("pluralises the problem count", () => {
        expect([0, 1, 2].map(formatProblemCount)).toEqual(["0 problems", "1 problem", "2 problems"]);
    });

    it("asks before opening a random problem", () => {
        expect(formatRandomPrompt({ id: "1068", title: "Weird Algorithm" })).toBe(
            "Randomly selected: [1068] Weird Algorithm\n\nOpen this problem?"
        );
        expect(formatRandomPrompt({ id: undefined, title: "Intro" })).toContain("[Unknown ID]");
    });
});
