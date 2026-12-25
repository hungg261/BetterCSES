import { ORIGINAL_LANGUAGE, TRANSLATION_LANGUAGES } from "../../core/languages.js";
import { NO_TRANSLATION } from "../../core/settings.js";
import { createElement, fillSelect, queryElement } from "../../ui/dom.js";
import { translateStatement } from "./translate-statement.js";

/** @typedef {import("../../types").Services} Services */

const CHOICES = [
    { value: ORIGINAL_LANGUAGE, label: "Original (English)" },
    ...TRANSLATION_LANGUAGES.map(({ code, name, english }) => ({ value: code, label: `${name} (${english})` })),
];

/**
 * @param {Pick<Services, "document" | "translator">} deps
 * @param {HTMLSelectElement} select
 * @returns {(language: string) => void} translates the statement and shows the language as chosen
 */
const createTranslator = ({ document, translator }, select) => {
    let queue = Promise.resolve();
    let pending = 0;

    return (language) => {
        select.value = language;
        select.disabled = true;
        pending += 1;
        // One after another: they write over the same paragraphs.
        queue = queue
            .then(() => translateStatement(document, (text) => translator.translate(text, language)))
            .catch((error) => console.error("BetterCSES: translation failed", error))
            .then(() => {
                pending -= 1;
                select.disabled = pending > 0;
            });
    };
};

/**
 * Translates to the language picked in the settings, now and whenever another one is picked.
 *
 * @param {Pick<Services, "pathname" | "settings" | "originalView">} deps
 * @param {(language: string) => void} translate
 */
const followSettings = ({ pathname, settings, originalView }, translate) => {
    let followed = NO_TRANSLATION;

    /** @param {Readonly<import("../../types").Settings>} next */
    const follow = ({ translateTo }) => {
        if (translateTo === followed) return;
        followed = translateTo;
        if (translateTo !== NO_TRANSLATION) translate(translateTo);
    };

    // The visitor may just have asked for this statement as written.
    if (originalView.take(pathname)) followed = settings.get().translateTo;
    else follow(settings.get());
    settings.subscribe(follow);
};

/**
 * Adds the language selector to the problem sidebar. Choosing English reloads the page.
 *
 * @param {Pick<Services, "document" | "pathname" | "translator" | "reload" | "settings" | "originalView">} deps
 * @param {object} [options]
 * @param {boolean} [options.automatic] also translate without being asked, if the settings say so
 */
export const addTranslationSection = (deps, { automatic = false } = {}) => {
    const { document, pathname, reload, settings, originalView } = deps;
    const sidebar = queryElement(document, ".nav.sidebar");
    if (!sidebar) return;

    const title = createElement(document, "h4", { text: "Translate (Beta)" });
    title.style.margin = "0.1em 0 0.5em 0";

    const select = createElement(document, "select");
    Object.assign(select.style, { width: "100%", padding: "4px", marginBottom: "10px" });
    fillSelect(document, select, CHOICES);
    const translate = createTranslator(deps, select);

    select.addEventListener("change", () => {
        if (select.value !== ORIGINAL_LANGUAGE) {
            translate(select.value);
            return;
        }
        if (automatic && settings.get().translateTo !== NO_TRANSLATION) originalView.keep(pathname);
        reload();
    });

    const container = createElement(document, "div");
    container.id = "translate-container";
    container.append(createElement(document, "hr"), title, select);
    sidebar.appendChild(container);

    if (automatic) followSettings(deps, translate);
};
