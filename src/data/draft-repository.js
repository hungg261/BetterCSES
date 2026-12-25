/** @param {string} problemId */
const keyOf = (problemId) => `bettercses:draft:${problemId}`;

/**
 * Code typed into Quick Submit, kept per problem for as long as the tab is open: reloading the page,
 * which choosing "Original" in the translator does, must not lose it.
 *
 * @param {() => Storage} getStorage called on every use, because merely reaching a blocked storage throws
 * @returns {import("../types").DraftRepository}
 */
export const createDraftRepository = (getStorage) => ({
    load: (problemId) => {
        try {
            return getStorage().getItem(keyOf(problemId)) ?? "";
        } catch {
            return "";
        }
    },
    save: (problemId, code) => {
        try {
            if (code) getStorage().setItem(keyOf(problemId), code);
            else getStorage().removeItem(keyOf(problemId));
        } catch {
            // Blocked or full. The code is still in the box; only the safety net is missing.
        }
    },
});
