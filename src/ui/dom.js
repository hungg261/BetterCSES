/**
 * @template {keyof HTMLElementTagNameMap} Tag
 * @param {Document} document
 * @param {Tag} tag
 * @param {{ className?: string, text?: string }} [options]
 * @returns {HTMLElementTagNameMap[Tag]}
 */
export const createElement = (document, tag, { className, text } = {}) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
};

/**
 * Replaces the choices of a dropdown.
 *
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
 * Builds the first element described by a piece of static, trusted markup.
 *
 * @param {Document} document
 * @param {string} html
 */
export const elementFromHtml = (document, html) => {
    const template = document.createElement("template");
    template.innerHTML = html.trim();
    return /** @type {HTMLElement} */ (template.content.firstChild);
};

/**
 * @param {ParentNode} root
 * @param {string} selector
 */
export const queryElement = (root, selector) => /** @type {HTMLElement | null} */ (root.querySelector(selector));

/**
 * @param {ParentNode} root
 * @param {string} selector
 */
export const queryElements = (root, selector) =>
    /** @type {HTMLElement[]} */ (Array.from(root.querySelectorAll(selector)));

/**
 * For elements the page is expected to have; throws when one is missing.
 *
 * @param {ParentNode} root
 * @param {string} selector
 */
export const requireElement = (root, selector) => {
    const element = queryElement(root, selector);
    if (!element) throw new Error(`Missing element: ${selector}`);
    return element;
};
