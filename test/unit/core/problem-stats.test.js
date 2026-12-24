import { describe, expect, it } from "vitest";
import { classifyScore, parseSubmissionDetail, summarizeProblems } from "../../../src/core/problem-stats.js";

describe("classifyScore", () => {
    it.each([
        ["task-score icon full", "solved"],
        ["task-score icon zero", "attempted"],
        ["task-score icon partial", "attempted"],
        ["task-score icon ", "untouched"],
        ["task-score icon", "untouched"],
        [null, "untouched"],
    ])("%j is %s", (scoreClass, status) => {
        expect(classifyScore(scoreClass)).toBe(status);
    });
});

describe("parseSubmissionDetail", () => {
    it("computes the acceptance rate", () => {
        expect(parseSubmissionDetail("50 / 200")).toEqual({ solvers: 50, acRate: 0.25 });
    });

    it("understands thousands separators", () => {
        expect(parseSubmissionDetail("1,234 / 2,468")).toEqual({ solvers: 1234, acRate: 0.5 });
    });

    it.each([
        [null, { solvers: 0, acRate: 0 }],
        ["0 / 0", { solvers: 0, acRate: 0 }],
        ["- / -", { solvers: 0, acRate: 0 }],
        ["5 / ?", { solvers: 5, acRate: 5 }],
    ])("never divides by zero for %j", (text, expected) => {
        expect(parseSubmissionDetail(text)).toEqual(expected);
    });

    it("rejects a counter without a separator", () => {
        expect(() => parseSubmissionDetail("12")).toThrow(TypeError);
    });
});

describe("summarizeProblems", () => {
    it("counts each status", () => {
        const problems = ["solved", "attempted", "untouched", "solved"].map((status, id) => ({ id, status }));

        expect(summarizeProblems(problems)).toEqual({
            total: 4,
            solved: 2,
            attempted: [problems[1]],
            untouched: 1,
        });
    });

    it("handles an empty list", () => {
        expect(summarizeProblems([])).toEqual({ total: 0, solved: 0, attempted: [], untouched: 0 });
    });
});
