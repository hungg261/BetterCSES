import { createElement } from "../../ui/dom.js";

/**
 * Rebuilds a list item from its saved markup, with badges after the problem name.
 *
 * @param {Document} document
 * @param {string} html
 * @param {string[]} badges
 */
export const createProblemItem = (document, html, badges) => {
    const wrapper = createElement(document, "div");
    wrapper.innerHTML = html;
    const item = wrapper.firstElementChild;
    const link = item?.querySelector("a") ?? null;
    badges.forEach((text) => link?.appendChild(createElement(document, "span", { className: "ext-badge", text })));
    return { item, link };
};
