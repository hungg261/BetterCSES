/** @typedef {import("../types").ScoreStatus} ScoreStatus */

const UNTOUCHED_CLASS = "task-score icon";

/**
 * @param {string | null} scoreClass class attribute of the `.task-score` icon, null without one
 * @returns {ScoreStatus}
 */
export const classifyScore = (scoreClass) => {
    if (scoreClass === null) return "untouched";
    const classes = scoreClass.split(/\s+/);
    if (classes.includes("full")) return "solved";
    if (classes.includes("zero") || scoreClass.trim() !== UNTOUCHED_CLASS) return "attempted";
    return "untouched";
};

/**
 * Reads CSES's "solved / attempted" counter, e.g. "1,234 / 5,678".
 *
 * @param {string | null} text null when the item has no counter
 */
export const parseSubmissionDetail = (text) => {
    if (text === null) return { solvers: 0, acRate: 0 };
    const [solved, attempted] = text.split("/");
    const solvers = parseInt(solved.replace(/,/g, ""), 10) || 0;
    const submissions = parseInt(attempted.replace(/,/g, ""), 10) || 1;
    return { solvers, acRate: solvers / submissions };
};

/**
 * @template {{ status: ScoreStatus }} T
 * @param {T[]} problems
 */
export const summarizeProblems = (problems) => {
    const solved = problems.filter((problem) => problem.status === "solved").length;
    const attempted = problems.filter((problem) => problem.status === "attempted");
    return { total: problems.length, solved, attempted, untouched: problems.length - solved - attempted.length };
};
