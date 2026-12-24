/**
 * @template {{ solved: boolean }} T
 * @param {T[]} problems
 * @param {boolean} exclude
 */
export const excludeSolvedProblems = (problems, exclude) =>
    exclude ? problems.filter((problem) => !problem.solved) : problems;

/**
 * Keeps the problems that carry every selected tag.
 *
 * @template {{ tags: string[] }} T
 * @param {T[]} problems
 * @param {Set<string>} selectedTags
 */
export const filterByTags = (problems, selectedTags) => {
    if (selectedTags.size === 0) return problems;
    return problems.filter((problem) => [...selectedTags].every((tag) => problem.tags.includes(tag)));
};

/** @param {{ tags: string[] }[]} problems */
export const collectTags = (problems) =>
    [...new Set(problems.flatMap((problem) => problem.tags))].sort((a, b) => a.localeCompare(b));

/**
 * @template T
 * @param {T[]} items non-empty
 * @param {() => number} random returns a number in [0, 1)
 */
export const pickRandom = (items, random) => items[Math.floor(random() * items.length)];

/** @param {number} count */
export const formatProblemCount = (count) => `${count} problem${count === 1 ? "" : "s"}`;

/** @param {{ id: string | undefined, title: string }} problem */
export const formatRandomPrompt = ({ id, title }) =>
    `Randomly selected: [${id || "Unknown ID"}] ${title}\n\nOpen this problem?`;
