import { createElement } from "./dom.js";

/**
 * Appends a titled, collapsed section to the sidebar and returns its <details> element.
 *
 * @param {Document} document
 * @param {Element} sidebar
 * @param {{ title: string, titleMargin: string, className?: string }} options
 */
export const appendSidebarSection = (document, sidebar, { title, titleMargin, className }) => {
    const heading = createElement(document, "h4", { text: title });
    heading.style.margin = titleMargin;
    const summary = createElement(document, "summary", { text: `Show ${title}` });
    summary.style.cursor = "pointer";
    const details = createElement(document, "details");
    details.appendChild(summary);

    const container = createElement(document, "div", { className });
    container.append(createElement(document, "hr"), heading, details);
    sidebar.appendChild(container);
    return details;
};
