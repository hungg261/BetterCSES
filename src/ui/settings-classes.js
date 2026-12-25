// Settings that only hide something are carried by classes on <html>, so that they take effect at
// once and can be undone without rebuilding the page.

/** @typedef {import("../types").Settings} Settings */

/** @type {[keyof Settings, string][]} each setting and what it hides when off */
const HIDEABLE = [
    ["quickSubmit", ".ext-quick-submit"],
    ["tags", ".ext-tags"],
    ["tips", ".ext-tips"],
    ["translation", "#translate-container"],
    ["problemNavigation", ".ext-problem-navigation"],
    ["backToTop", ".ext-back-to-top"],
];

/** !important, because the floating buttons show and hide themselves with inline styles. */
export const HIDING_RULES = HIDEABLE.map(
    ([key, selector]) => `:root.ext-off-${key} ${selector} { display: none !important; }`
).join("\n    ");

/**
 * @param {Document} document
 * @param {Readonly<Settings>} settings
 */
export const reflectSettings = (document, settings) => {
    HIDEABLE.forEach(([key]) => document.documentElement.classList.toggle(`ext-off-${key}`, !settings[key]));
};
