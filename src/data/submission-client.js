import { getSourceFileName } from "../core/source-file.js";
import { isLanguageLocked, parseSubmitOptions } from "../core/submit-options.js";

/** @typedef {import("../types").Submission} Submission */
/** @typedef {import("../types").SubmitForm} SubmitForm */

const SUBMIT_URL = "/course/send.php";

/** @param {Submission} submission */
export const buildSubmissionForm = ({ csrfToken, problemId, language, option, file }) => {
    const form = new FormData();
    form.append("csrf_token", csrfToken);
    form.append("task", problemId);
    form.append("lang", language);
    if (option !== null) form.append("option", option);
    form.append("target", "problemset");
    form.append("type", "course");
    form.append("file", file, getSourceFileName(language));
    return form;
};

/**
 * What the submit page of a problem offers, read from its HTML. Null unless all of it is there.
 *
 * @param {Document} page
 * @param {string} problemId
 * @returns {SubmitForm | null}
 */
const readSubmitForm = (page, problemId) => {
    const form = page.querySelector(`form[action="${SUBMIT_URL}"]`);
    const csrfToken = /** @type {HTMLInputElement | null | undefined} */ (
        form?.querySelector('input[name="csrf_token"]')
    )?.value;
    const script = Array.from(page.querySelectorAll("script:not([src])"), (element) => element.textContent).join("\n");
    const optionsByLanguage = parseSubmitOptions(script);
    if (!form || !csrfToken || !optionsByLanguage || isLanguageLocked(script, problemId)) return null;

    const entries = /** @type {HTMLOptionElement[]} */ (Array.from(form.querySelectorAll("#lang option")));
    const languages = entries.map(({ value, textContent }) => ({
        value,
        label: textContent?.trim() ?? "",
        ...(optionsByLanguage.get(value) ?? { options: [], defaultOption: null }),
    }));
    // The list starts with an empty "?" entry, so that alone is not a language.
    return languages.some(({ value }) => value) ? { csrfToken, languages } : null;
};

/**
 * @param {object} deps
 * @param {import("../types").FetchLike} deps.fetch
 * @param {(html: string) => Document} deps.parseHtml must not run the scripts of what it parses
 * @returns {import("../types").SubmissionClient}
 */
export const createSubmissionClient = ({ fetch, parseHtml }) => ({
    loadForm: async (problemId) => {
        const response = await fetch(`/problemset/submit/${problemId}/`);
        if (!response.ok) return null;
        return readSubmitForm(parseHtml(await response.text()), problemId);
    },
    submit: (submission) => fetch(SUBMIT_URL, { method: "POST", body: buildSubmissionForm(submission) }),
});
