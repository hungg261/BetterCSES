/**
 * The submit-page choices kept between visits.
 *
 * @param {import("../types").StorageArea} storage
 * @returns {import("../types").PreferencesRepository}
 */
export const createPreferencesRepository = (storage) => ({
    load: () => storage.get(["language", "option"]),
    saveLanguage: (language) => storage.set({ language }),
    saveOption: (option) => storage.set({ option }),
});
