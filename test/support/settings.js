import { createSettingsStore } from "../../src/core/settings-store.js";
import { createSettingsRepository } from "../../src/data/settings-repository.js";

/** Extension storage held in memory. */
export const memoryStorage = (initial = {}) => {
    const stored = structuredClone(initial);
    return {
        stored,
        get: async (keys) =>
            Object.fromEntries(keys.filter((key) => key in stored).map((key) => [key, structuredClone(stored[key])])),
        set: async (items) => {
            Object.assign(stored, structuredClone(items));
        },
    };
};

/** The real settings store over storage in memory, already holding `values`. */
export const memorySettings = (values = {}, storage = memoryStorage()) => {
    const settings = createSettingsStore(createSettingsRepository(storage));
    settings.set(values);
    return settings;
};
