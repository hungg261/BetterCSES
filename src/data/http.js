/** @typedef {import("../types").FetchLike} FetchLike */

/**
 * The time limit applies until the response headers arrive.
 *
 * @param {FetchLike} fetch
 * @param {string} url
 * @param {number} timeoutMs
 * @returns {Promise<unknown>}
 */
export const fetchJsonWithTimeout = async (fetch, url, timeoutMs) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetch(url, { signal: controller.signal });
        clearTimeout(timer);
        if (!response.ok) throw new Error("HTTP error");
        return await response.json();
    } finally {
        clearTimeout(timer);
    }
};

/**
 * Tries the remote copy first, then the local one; resolves to {} when both fail.
 *
 * @param {FetchLike} fetch
 * @param {string} remoteUrl
 * @param {string} localUrl
 * @param {number} [timeoutMs]
 * @returns {Promise<unknown>}
 */
export const fetchJsonWithFallback = async (fetch, remoteUrl, localUrl, timeoutMs = 2000) => {
    try {
        return await fetchJsonWithTimeout(fetch, remoteUrl, timeoutMs);
    } catch {
        try {
            const response = await fetch(localUrl);
            return await response.json();
        } catch {
            return {};
        }
    }
};
