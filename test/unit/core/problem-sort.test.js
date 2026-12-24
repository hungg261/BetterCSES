import { describe, expect, it } from "vitest";
import { SORT_OPTIONS, sortProblems } from "../../../src/core/problem-sort.js";

const problems = [
    { name: "a", solvers: 10, acRate: 0.5 },
    { name: "b", solvers: 30, acRate: 0.1 },
    { name: "c", solvers: 20, acRate: 0.9 },
    { name: "d", solvers: 30, acRate: 0.5 },
];
const names = (list) => list.map((p) => p.name).join("");

describe("sortProblems", () => {
    it("orders by solvers, keeping ties in their original order", () => {
        expect(names(sortProblems(problems, "solvers"))).toBe("bdca");
    });

    it("orders by AC rate, keeping ties in their original order", () => {
        expect(names(sortProblems(problems, "acRate"))).toBe("cadb");
    });

    it.each(["default", "", "unknown"])("keeps the given order for %j", (mode) => {
        expect(names(sortProblems(problems, mode))).toBe("abcd");
    });

    it("never changes the input", () => {
        const input = [...problems];
        const result = sortProblems(input, "solvers");

        expect(names(input)).toBe("abcd");
        expect(result).not.toBe(input);
    });

    it("offers exactly the modes it implements", () => {
        expect(SORT_OPTIONS.map((o) => o.value)).toEqual(["default", "solvers", "acRate"]);
    });
});
