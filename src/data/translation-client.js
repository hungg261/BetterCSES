const TRANSLATE_URL = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en";

/**
 * @param {object} deps
 * @param {import("../types").FetchLike} deps.fetch
 * @returns {import("../types").TranslationClient}
 */
export const createTranslationClient = ({ fetch }) => ({
    /** Resolves to the untranslated text when the service cannot be used. */
    async translate(text, targetLanguage) {
        const url = `${TRANSLATE_URL}&tl=${targetLanguage}&dt=t&q=${encodeURIComponent(text)}`;
        try {
            const response = await fetch(url);
            const data = /** @type {[[string][]]} */ (await response.json());
            return data[0].map((sentence) => sentence[0]).join("");
        } catch {
            return text;
        }
    },
});
