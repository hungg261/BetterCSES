import { fetchJsonWithFallback } from "./http.js";

// Released versions of the extension download these paths from master: do not move the files.
const REMOTE_DATABASE_URL = "https://raw.githubusercontent.com/hungg261/BetterCSES/refs/heads/master/database/";

/** @typedef {Record<string, string[]>} ProblemDatabase */

/**
 * Tags and tips per problem, each database downloaded at most once.
 *
 * @param {object} deps
 * @param {import("../types").FetchLike} deps.fetch
 * @param {(path: string) => string} deps.getLocalUrl resolves a file bundled with the extension
 * @returns {import("../types").ProblemMetadataRepository}
 */
export const createProblemMetadataRepository = ({ fetch, getLocalUrl }) => {
    /** @param {string} fileName */
    const createLookup = (fileName) => {
        /** @type {Promise<ProblemDatabase> | null} */
        let download = null;

        /** @param {string} problemId */
        return async (problemId) => {
            download ??= /** @type {Promise<ProblemDatabase>} */ (
                fetchJsonWithFallback(fetch, REMOTE_DATABASE_URL + fileName, getLocalUrl(`database/${fileName}`))
            );
            const database = await download;
            return database[problemId] || [];
        };
    };

    return { getTags: createLookup("tags.json"), getTips: createLookup("tips.json") };
};
