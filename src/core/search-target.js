/**
 * Where the popup search should go: a link as is, a task ID, or a title search.
 *
 * @param {string} query
 * @returns {string | null} null for a blank query
 */
export const resolveSearchTarget = (query) => {
    const name = query.trim();
    if (!name) return null;
    if (name.startsWith("http://") || name.startsWith("https://")) return name;
    if (/^\d+$/.test(name)) return `https://cses.fi/problemset/task/${name}`;
    return `https://google.com/search?q=${encodeURIComponent("site:cses.fi/problemset " + name)}&btnI=1`;
};
