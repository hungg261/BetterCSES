import { normalizeSettings } from "../core/settings.js";

const KEY = "settings";

/**
 * @param {import("../types").StorageArea} storage
 * @returns {import("../types").SettingsRepository}
 */
export const createSettingsRepository = (storage) => {
    /** The last write. Each one waits for the one before, so that quick changes all survive. */
    let writing = Promise.resolve();
    const readStored = async () => /** @type {object | undefined} */ ((await storage.get([KEY]))[KEY]);

    return {
        async load() {
            await writing.catch(() => {});
            return normalizeSettings(await readStored());
        },
        save(patch) {
            // Merged into what is stored by now, which keeps what another tab changed.
            writing = writing
                .catch(() => {})
                .then(async () => storage.set({ [KEY]: { ...(await readStored()), ...patch } }));
            return writing;
        },
    };
};
