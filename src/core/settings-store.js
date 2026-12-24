import { DEFAULT_SETTINGS, normalizeSettings } from "./settings.js";

/** @typedef {Readonly<import("../types").Settings>} Settings */

/**
 * The settings as this page knows them. Reading is immediate; a change is announced at once and
 * written in the background.
 *
 * @param {import("../types").SettingsRepository} repository
 * @returns {import("../types").SettingsStore}
 */
export const createSettingsStore = (repository) => {
    /** @type {Settings} */
    let current = DEFAULT_SETTINGS;
    let changes = 0;
    /** @type {Set<(settings: Settings) => void>} */
    const listeners = new Set();

    /** @param {Settings} next */
    const publish = (next) => {
        current = next;
        listeners.forEach((listener) => {
            try {
                listener(current);
            } catch (error) {
                console.error("BetterCSES: a setting could not be applied", error);
            }
        });
    };

    return {
        get: () => current,
        subscribe(listener) {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        async load() {
            const changesBefore = changes;
            const stored = await repository.load();
            // A change made while reading is newer than what was read.
            if (changes === changesBefore) publish(stored);
        },
        async set(patch) {
            changes += 1;
            publish(normalizeSettings({ ...current, ...patch }));
            try {
                await repository.save(patch);
            } catch (error) {
                console.error("BetterCSES: the settings could not be saved", error);
            }
        },
    };
};
