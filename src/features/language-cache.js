// Keeps the language and option of the submit form between visits.

import { queryElement } from "../ui/dom.js";

/** @typedef {Pick<import("../types").Services, "document" | "preferences">} Deps */

// The page fills the option list in response to the language changing, hence the pauses.
const STEP_MS = 300;

/** @param {Document} document */
const findSelectors = (document) => {
    const language = /** @type {HTMLSelectElement | null} */ (queryElement(document, "#lang"));
    const option = /** @type {HTMLSelectElement | null} */ (queryElement(document, "#option"));
    return language && option ? { language, option } : null;
};

/** @param {Deps} deps */
export const restoreLanguageSelection = async ({ document, preferences }) => {
    const selectors = findSelectors(document);
    if (!selectors) return;
    const { language, option } = selectors;

    const stored = await preferences.load();
    setTimeout(() => {
        if (stored.language) language.value = stored.language;
        language.dispatchEvent(new Event("change"));
        setTimeout(() => {
            // Which options exist depends on the language: one saved for another is not offered.
            const offered = Array.from(option.options).some(({ value }) => value === stored.option);
            if (!stored.option || !offered) return;
            option.value = stored.option;
            option.dispatchEvent(new Event("change"));
        }, STEP_MS);
    }, STEP_MS);
};

/** @param {Deps} deps */
export const rememberLanguageSelection = ({ document, preferences }) => {
    const selectors = findSelectors(document);
    if (!selectors) return;
    const { language, option } = selectors;

    language.addEventListener("change", () => preferences.saveLanguage(language.value));
    option.addEventListener("change", () => preferences.saveOption(option.value));
};
