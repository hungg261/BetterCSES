/**
 * Which groups of features apply to a page.
 *
 * @param {string} url full page URL
 */
export const getRoutes = (url) => ({
    submit: url.includes("/submit"),
    problem: url.includes("/task/") || url.includes("/view/") || url.includes("/stats/"),
    task: url.includes("/task/"),
    problemList: url.endsWith("/problemset/") || url.endsWith("/problemset") || url.includes("/list"),
    sharedCode: url.includes("/result/") || url.includes("/paste/"),
});

/**
 * @param {string} pathname
 * @returns {string | null}
 */
export const getProblemId = (pathname) =>
    pathname.match(/\/(?:task|submit|view|stats|hack|result)\/(\d+)/)?.[1] ?? null;

/**
 * Index of the sidebar entry for the open problem, or -1.
 *
 * @param {{ path: string, current: boolean }[]} links
 * @param {string} pathname
 */
export const findCurrentProblemIndex = (links, pathname) =>
    links.findIndex(({ path, current }) => pathname.includes(path) || current);
