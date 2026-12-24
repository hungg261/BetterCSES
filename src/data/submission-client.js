import { getSourceFileName } from "../core/source-file.js";

/** @typedef {import("../types").Submission} Submission */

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
 * @param {object} deps
 * @param {import("../types").FetchLike} deps.fetch
 * @returns {import("../types").SubmissionClient}
 */
export const createSubmissionClient = ({ fetch }) => ({
    submit: (submission) => fetch(SUBMIT_URL, { method: "POST", body: buildSubmissionForm(submission) }),
});
