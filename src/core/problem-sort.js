export const SORT_OPTIONS = [
    { value: "default", label: "Sort: Default" },
    { value: "solvers", label: "Sort: Solvers" },
    { value: "acRate", label: "Sort: AC Rate" },
];

/**
 * Returns a sorted copy. "default" (or any unknown mode) keeps the given order.
 *
 * @template {{ solvers: number, acRate: number }} T
 * @param {T[]} problems
 * @param {string} mode
 * @returns {T[]}
 */
export const sortProblems = (problems, mode) => {
    const sorted = [...problems];
    if (mode === "solvers") sorted.sort((a, b) => b.solvers - a.solvers);
    else if (mode === "acRate") sorted.sort((a, b) => b.acRate - a.acRate);
    return sorted;
};
