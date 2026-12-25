// Submitting from the task page itself, without going to the submit page.

import { getProblemId } from "../../core/routes.js";
import { isQuickSubmitShortcut, isSubmitShortcut } from "../../core/shortcuts.js";
import { chooseOption } from "../../core/submit-options.js";
import { fillSelect, queryElement } from "../../ui/dom.js";
import { enableTabIndent } from "./code-editor.js";
import { createPanel } from "./panel.js";

/** @typedef {import("../../types").SubmitForm} SubmitForm */
/** @typedef {import("../../types").Preferences} Preferences */
/**
 * @typedef {Pick<import("../../types").Services,
 *     "window" | "document" | "pathname" | "navigate" | "submissions" | "preferences" | "drafts" | "settings">} Deps
 */

/**
 * Language and option, started from the choices remembered from either page and saved on change.
 *
 * @param {Document} document
 * @param {ReturnType<typeof createPanel>} panel
 * @param {SubmitForm["languages"]} languages
 * @param {import("../../types").PreferencesRepository} preferences
 * @param {Preferences} saved
 */
const bindLanguage = (document, { language, option, optionField }, languages, preferences, saved) => {
    const remembered = { ...saved };
    const showOptions = () => {
        const current = languages.find(({ value }) => value === language.value);
        const options = current?.options ?? [];
        fillSelect(document, option, options.map((name) => ({ value: name, label: name })));
        if (current) option.value = chooseOption(current, remembered.option) ?? "";
        optionField.hidden = options.length === 0;
    };

    fillSelect(document, language, languages);
    // A language remembered from another problem may not be offered for this one.
    const offered = languages.find(({ value }) => value === remembered.language);
    if (offered) language.value = offered.value;
    showOptions();

    language.addEventListener("change", () => {
        showOptions();
        remembered.language = language.value;
        preferences.saveLanguage(language.value);
    });
    option.addEventListener("change", () => {
        remembered.option = option.value;
        preferences.saveOption(option.value);
    });
};

/**
 * @param {Deps} deps
 * @param {ReturnType<typeof createPanel>} panel
 * @param {string} problemId
 * @param {string} csrfToken
 */
const bindSubmission = ({ window, submissions, navigate, settings }, panel, problemId, csrfToken) => {
    const { root, code, language, option, optionField, button, showStatus } = panel;
    let sending = false;

    /** @param {boolean} value */
    const setSending = (value) => {
        sending = value;
        button.disabled = value;
    };

    /**
     * @param {string} message
     * @param {HTMLElement} field where to fix it
     */
    const refuse = (message, field) => {
        showStatus(message, { error: true });
        field.focus();
    };

    /**
     * @param {string} message
     * @param {{ href: string, text: string }} link
     */
    const fail = (message, link) => {
        setSending(false);
        showStatus(message, { error: true, link });
    };

    const submit = async () => {
        if (sending) return;
        if (!code.value.trim()) return refuse("Write or paste your code first.", code);
        if (!language.value) return refuse("Choose a language first.", language);

        setSending(true);
        showStatus("Submitting...");
        let response;
        try {
            response = await submissions.submit({
                csrfToken,
                problemId,
                language: language.value,
                option: optionField.hidden ? null : option.value,
                file: new Blob([code.value], { type: "text/plain" }),
            });
        } catch {
            // The connection can drop after the upload has arrived, so do not invite a blind retry.
            return fail("Connection lost. CSES may still have received your code.", {
                href: `/problemset/view/${problemId}/`,
                text: "Check your results",
            });
        }

        // An accepted upload is redirected to its result; anything else stays on the upload address.
        if (!response.ok || new URL(response.url).pathname === "/course/send.php") {
            return fail("CSES did not accept the submission.", {
                href: `/problemset/submit/${problemId}/`,
                text: "Open the Submit page",
            });
        }
        // Stays locked: the page is on its way to the result.
        showStatus("Submitted. Opening the result...");
        navigate(response.url);
    };

    button.addEventListener("click", submit);
    // Stopped here so that it does not also reach the page-wide hotkey, which leaves for the submit page.
    root.addEventListener("keydown", (event) => {
        if (!settings.get().submitShortcut || !isSubmitShortcut(event)) return;
        event.preventDefault();
        event.stopPropagation();
        submit();
    });
    // Back can restore the page exactly as it was left, which is in the middle of submitting.
    window.addEventListener("pageshow", (event) => {
        if (!event.persisted) return;
        setSending(false);
        showStatus("");
    });
};

/**
 * @param {Deps} deps
 * @param {Element} content
 * @param {string} problemId
 * @param {SubmitForm} form
 * @param {Preferences} saved
 */
const mountPanel = (deps, content, problemId, { csrfToken, languages }, saved) => {
    const { window, document, preferences, drafts, settings } = deps;
    const panel = createPanel(document);
    const { root, code } = panel;

    panel.showShortcut(settings.get().submitShortcut);
    settings.subscribe(({ submitShortcut }) => panel.showShortcut(submitShortcut));

    bindLanguage(document, panel, languages, preferences, saved);
    code.value = drafts.load(problemId);
    code.addEventListener("input", () => drafts.save(problemId, code.value));
    enableTabIndent(document, code, () => settings.get().indent);
    bindSubmission(deps, panel, problemId, csrfToken);

    // Right below the statement, whose last block is the last example.
    const statement = queryElement(content, ".md");
    if (statement) statement.after(root);
    else content.appendChild(root);

    window.addEventListener("keydown", (event) => {
        // Switched off, the panel is hidden and the key is left to the browser.
        if (!settings.get().quickSubmit || !isQuickSubmitShortcut(event)) return;
        event.preventDefault();
        root.scrollIntoView({ behavior: "smooth", block: "center" });
        code.focus({ preventScroll: true });
    });
};

/**
 * Adds the panel to a problemset task, for a visitor who is signed in.
 *
 * @param {Deps} deps
 */
export const addQuickSubmit = async (deps) => {
    const { document, pathname, submissions, preferences } = deps;
    const problemId = getProblemId(pathname);
    if (!problemId || !pathname.startsWith("/problemset/task/")) return;
    // Only a signed-in visitor gets the Submit tab, so nobody else costs CSES a request.
    const content = queryElement(document, ".content");
    if (!content || !queryElement(document, '.nav a[href^="/problemset/submit/"]')) return;

    const [form, saved] = await Promise.all([submissions.loadForm(problemId), preferences.load()]);
    if (form) mountPanel(deps, content, problemId, form, saved);
};
