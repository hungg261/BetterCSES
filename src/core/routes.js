/**
 * Which groups of features apply to a page.
 *
 * @param {string} url full page URL
 */
export const getRoutes = (url) => {
    // Only the path says what the page is: the "#topic-3" left by the table of contents must not.
    const { pathname } = new URL(url);
    return {
        submit: pathname.includes("/submit"),
        problem: pathname.includes("/task/") || pathname.includes("/view/") || pathname.includes("/stats/"),
        task: pathname.includes("/task/"),
        problemList: pathname.endsWith("/problemset/") || pathname.endsWith("/problemset") || pathname.includes("/list"),
        sharedCode: pathname.includes("/result/") || pathname.includes("/paste/"),
    };
};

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
