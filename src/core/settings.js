// What the visitor can change, and what it is when they have not.

import { TRANSLATION_LANGUAGES } from "./languages.js";
import { SORT_OPTIONS } from "./problem-sort.js";

/** @typedef {import("../types").Settings} Settings */

export const NO_TRANSLATION = "off";

export const INDENT_CHOICES = [
    { value: "4", label: "4 spaces" },
    { value: "2", label: "2 spaces" },
    { value: "tab", label: "Tab character" },
];

/** @type {Readonly<Settings>} */
export const DEFAULT_SETTINGS = Object.freeze({
    quickSubmit: true,
    tags: true,
    tips: true,
    translation: true,
    translateTo: NO_TRANSLATION,
    submitShortcut: true,
    indent: "4",
    problemNavigation: true,
    backToTop: true,
    dashboardOpen: true,
    flatList: false,
    flatSort: "default",
});

/**
 * The settings that are picked from a list instead of being on or off.
 *
 * @type {Partial<Record<keyof Settings, string[]>>}
 */
const CHOICES = {
    translateTo: [NO_TRANSLATION, ...TRANSLATION_LANGUAGES.map(({ code }) => code)],
    indent: INDENT_CHOICES.map(({ value }) => value),
    flatSort: SORT_OPTIONS.map(({ value }) => value),
};

/**
 * Complete and valid settings from whatever was stored: a value that is missing, of the wrong kind
 * or no longer offered becomes the default.
 *
 * @param {unknown} stored
 * @returns {Settings}
 */
export const normalizeSettings = (stored) => {
    const source = /** @type {Record<string, unknown>} */ (stored && typeof stored === "object" ? stored : {});
    const entries = Object.entries(DEFAULT_SETTINGS).map(([key, fallback]) => {
        const value = source[key];
        const choices = CHOICES[/** @type {keyof Settings} */ (key)];
        const valid = choices ? choices.includes(/** @type {string} */ (value)) : typeof value === typeof fallback;
        return [key, valid ? value : fallback];
    });
    return /** @type {Settings} */ (Object.fromEntries(entries));
};
