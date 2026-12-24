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

/**
 * Opens a "#topic-N" address at its topic. The headings only get their anchors now, after the
 * browser has looked for them. On reload and history navigation the browser restores the
 * scroll position itself.
 *
 * @param {Pick<import("../../types").Services, "window" | "document">} deps
 */
export const scrollToLinkedTopic = ({ window, document }) => {
    const { hash } = window.location;
    if (!/^#topic-\d+$/.test(hash)) return;
    const [navigation] = /** @type {PerformanceNavigationTiming[]} */ (window.performance.getEntriesByType("navigation"));
    if (navigation && navigation.type !== "navigate") return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
};
