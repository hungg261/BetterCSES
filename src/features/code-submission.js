// Submitting pasted code from the submit page.

import { getProblemId } from "../core/routes.js";
import { createElement, queryElement, requireElement } from "../ui/dom.js";

/** @param {Pick<import("../types").Services, "document">} deps */
export const addCodeInput = ({ document }) => {
    const form = queryElement(document, "form");
    if (!form) return;

    const codeArea = createElement(document, "textarea");
    codeArea.id = "code";
    Object.assign(codeArea.style, { width: "100%", height: "300px", marginBottom: "10px" });
    codeArea.placeholder = "Paste your code here...";
    form.insertBefore(codeArea, form.children[5] || form.firstChild);
    codeArea.focus();
};

/**
 * Reads the fields of the submit form. Throws when the form lacks one of them, which leaves
 * the click to the browser's own form submission.
 *
 * @param {Document} document
 * @param {string} problemId
 * @param {Blob} file
 * @returns {import("../types").Submission}
 */
const readSubmission = (document, problemId, file) => {
    const csrfToken = /** @type {HTMLInputElement} */ (requireElement(document, "input[name='csrf_token']")).value;
    const language = /** @type {HTMLSelectElement} */ (requireElement(document, "#lang")).value;
    const option = /** @type {HTMLSelectElement} */ (requireElement(document, "#option"));
    return { csrfToken, problemId, language, option: option.disabled ? null : option.value, file };
};

/**
 * Sends pasted code (or the chosen file) when the submit button is clicked.
 *
 * @param {Pick<import("../types").Services, "document" | "pathname" | "submissions" | "navigate">} deps
 */
export const handleSubmitButton = ({ document, pathname, submissions, navigate }) => {
    const button = queryElement(document, "input[type='submit']");
    if (!button) return;

    /** @param {Blob} file */
    const upload = (file) => {
        const problemId = getProblemId(pathname);
        if (!problemId) return;
        submissions.submit(readSubmission(document, problemId, file)).then((response) => {
            if (response.ok) navigate(response.url);
        });
    };

    button.addEventListener("click", (event) => {
        const code = /** @type {HTMLTextAreaElement | null} */ (queryElement(document, "#code"))?.value;
        if (!code) {
            // The browser's own submission still happens in this case.
            const chosen = /** @type {HTMLInputElement | null} */ (queryElement(document, "input[type='file']"))
                ?.files?.[0];
            if (chosen) upload(chosen);
            return;
        }
        upload(new Blob([code], { type: "text/plain" }));
        event.preventDefault();
    });
};
