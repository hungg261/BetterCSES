import { createElement, queryElements } from "../../ui/dom.js";

/**
 * Links to every visible <h2> except the first one of the page.
 *
 * @param {Document} document
 */
export const createTableOfContents = (document) => {
    const list = createElement(document, "ul", { className: "ext-toc-list" });
    queryElements(document, "h2").forEach((heading, index) => {
        if (index === 0 || heading.style.display === "none") return;
        const text = /** @type {string} */ (heading.childNodes[0].nodeValue).trim();
        const link = createElement(document, "a", { text });
        link.href = `#${heading.id}`;
        const item = createElement(document, "li");
        item.appendChild(link);
        list.appendChild(item);
    });

    const section = createElement(document, "details", { className: "ext-container ext-toc" });
    section.append(createElement(document, "summary", { className: "ext-summary", text: "Table of Contents" }), list);
    return section;
};
