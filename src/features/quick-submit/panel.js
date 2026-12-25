// The markup of the Quick Submit panel. It deliberately uses no <p> or <li>: the translator
// rewrites those.

import { createElement } from "../../ui/dom.js";

/**
 * @param {Document} document
 * @param {HTMLSelectElement} select
 * @param {{ value: string, label: string }[]} choices
 */
export const fillSelect = (document, select, choices) => {
    select.replaceChildren(
        ...choices.map(({ value, label }) => {
            const element = createElement(document, "option", { text: label });
            element.value = value;
            return element;
        })
    );
};

/**
 * @param {Document} document
 * @param {string} caption
 * @param {HTMLSelectElement} select
 */
const createField = (document, caption, select) => {
    const field = createElement(document, "label", { text: caption });
    field.appendChild(select);
    return field;
};

/** @param {Document} document */
export const createPanel = (document) => {
    const root = createElement(document, "section", { className: "ext-quick-submit" });
    root.id = "ext-quick-submit";

    const code = createElement(document, "textarea", { className: "ext-quick-code" });
    code.placeholder = "Paste your code here... (Ctrl+Enter submits)";
    code.spellcheck = false;
    code.setAttribute("aria-label", "Source code");

    const language = createElement(document, "select", { className: "ext-quick-language" });
    const option = createElement(document, "select", { className: "ext-quick-option" });
    const optionField = createField(document, "Option: ", option);

    const button = createElement(document, "button", { className: "ext-quick-button", text: "Submit" });
    button.type = "button";
    button.title = "Submit (Ctrl+Enter)";

    const controls = createElement(document, "div", { className: "ext-quick-controls" });
    controls.append(createField(document, "Language: ", language), optionField, button);

    const status = createElement(document, "div", { className: "ext-quick-status" });
    status.setAttribute("role", "status");

    root.append(createElement(document, "h2", { className: "ext-quick-title", text: "Quick Submit" }), code, controls, status);

    /**
     * @param {string} message
     * @param {object} [details]
     * @param {boolean} [details.error]
     * @param {{ href: string, text: string }} [details.link]
     */
    const showStatus = (message, { error = false, link } = {}) => {
        status.textContent = message;
        status.classList.toggle("ext-quick-error", error);
        if (!link) return;
        const anchor = createElement(document, "a", { text: link.text });
        anchor.href = link.href;
        status.append(" ", anchor);
    };

    return { root, code, language, option, optionField, button, showStatus };
};
