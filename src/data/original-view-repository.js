/** @param {string} pathname */
const keyOf = (pathname) => `bettercses:original:${pathname}`;

/**
 * Remembers across one reload that the visitor asked for a statement as it was written, which
 * matters when statements are translated automatically.
 *
 * @param {() => Storage} getStorage called on every use, because merely reaching a blocked storage throws
 * @returns {import("../types").OriginalViewRepository}
 */
export const createOriginalViewRepository = (getStorage) => ({
    keep(pathname) {
        try {
            getStorage().setItem(keyOf(pathname), "1");
        } catch {
            // Without storage the next load translates again.
        }
    },
    take(pathname) {
        try {
            const storage = getStorage();
            const asked = storage.getItem(keyOf(pathname)) !== null;
            storage.removeItem(keyOf(pathname));
            return asked;
        } catch {
            return false;
        }
    },
});
