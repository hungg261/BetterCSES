// The submit page lists the languages in its markup, but builds the Option list from two literals
// in its own script, each on a line of its own:
//   var options = {"C++":["C++11","C++17"],...}
//   var defaults = {"C++":"C++20",...}

/** @typedef {{ options: string[], defaultOption: string | null }} LanguageOptions */

/** @param {unknown} value */
const isName = (value) => typeof value === "string" || typeof value === "number";

/**
 * @param {string} script
 * @param {string} name
 * @returns {Record<string, unknown> | null}
 */
const readObject = (script, name) => {
    const literal = script.match(new RegExp(`^\\s*var ${name} = (\\{.*\\});?\\s*$`, "m"))?.[1];
    if (!literal) return null;
    try {
        return /** @type {Record<string, unknown>} */ (JSON.parse(literal));
    } catch {
        return null;
    }
};

/**
 * @param {string} script the inline script of a submit page
 * @returns {Map<string, LanguageOptions> | null} by language. Null when the script no longer reads
 *   this way: guessing could submit with the wrong option.
 */
export const parseSubmitOptions = (script) => {
    const options = readObject(script, "options");
    const defaults = readObject(script, "defaults");
    if (!options || !defaults) return null;

    /** @type {Map<string, LanguageOptions>} */
    const byLanguage = new Map();
    for (const [language, list] of Object.entries(options)) {
        if (!Array.isArray(list) || !list.every(isName)) return null;
        const names = list.map(String);
        const preferred = String(defaults[language]);
        byLanguage.set(language, {
            options: names,
            defaultOption: names.includes(preferred) ? preferred : (names[0] ?? null),
        });
    }
    return byLanguage;
};

/**
 * Whether the page fixes the language of a problem itself, which a copy of its form cannot do.
 *
 * @param {string} script
 * @param {string} problemId digits only
 */
export const isLanguageLocked = (script, problemId) =>
    new RegExp(`\\btype\\[${problemId}\\]\\s*=\\s*1\\b`).test(script);

/**
 * The option to select for a language: the remembered one if it is offered, else CSES's default.
 *
 * @param {LanguageOptions} language
 * @param {string | undefined} remembered
 */
export const chooseOption = ({ options, defaultOption }, remembered) =>
    remembered && options.includes(remembered) ? remembered : defaultOption;
