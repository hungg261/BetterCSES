import { createElement } from "../../ui/dom.js";

/** @typedef {ReturnType<typeof import("../../core/problem-stats.js").summarizeProblems<import("../../types").ListedProblem>>} Summary */

/**
 * @param {Document} document
 * @param {Summary} summary
 */
const createStatsLine = (document, { total, solved, untouched, attempted }) => {
    /**
     * @param {number} count
     * @param {string} [className]
     */
    const value = (count, className) =>
        createElement(document, "strong", { className, text: count.toLocaleString() });

    const line = createElement(document, "p", { className: "ext-stats-line" });
    line.append(
        "Total: ",
        value(total),
        " | Solved: ",
        value(solved, "ext-stat-solved"),
        " | Untouched: ",
        value(untouched),
        " | Unsolved: ",
        value(attempted.length, "ext-stat-unsolved")
    );
    return line;
};

/**
 * @param {Document} document
 * @param {Summary["attempted"]} attempted
 */
const createUnsolvedList = (document, attempted) => {
    const list = createElement(document, "ul", { className: "ext-unsolved-list" });
    attempted.forEach(({ linkText, url }) => {
        const link = createElement(document, "a", { text: linkText });
        link.href = url;
        const item = createElement(document, "li");
        item.appendChild(link);
        list.appendChild(item);
    });

    const details = createElement(document, "details", { className: "ext-unsolved" });
    const title = createElement(document, "summary", { text: `Show unsolved problems (${attempted.length})` });
    details.append(title, list);
    return details;
};

/**
 * The open "Dashboard & Settings" panel: statistics, unsolved problems, then the given sections.
 *
 * @param {Document} document
 * @param {object} options
 * @param {Summary} options.summary
 * @param {HTMLElement[]} options.sections
 */
export const createDashboard = (document, { summary, sections }) => {
    const content = createElement(document, "div", { className: "ext-dashboard-content" });
    content.appendChild(createStatsLine(document, summary));
    if (summary.attempted.length > 0) content.appendChild(createUnsolvedList(document, summary.attempted));
    content.append(...sections);

    const dashboard = createElement(document, "details", { className: "ext-container ext-dashboard" });
    dashboard.open = true;
    const title = createElement(document, "summary", { className: "ext-summary", text: "Dashboard & Settings" });
    dashboard.append(title, content);
    return dashboard;
};
