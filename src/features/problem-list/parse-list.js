// Reads the problem list page without changing it.

import { classifyScore, parseSubmissionDetail } from "../../core/problem-stats.js";
import { queryElement, queryElements } from "../../ui/dom.js";

/** @typedef {import("../../types").ListedProblem} ListedProblem */
/** @typedef {import("../../types").Topic} Topic */

/** @param {Element} heading */
export const findTaskList = (heading) => {
    const next = /** @type {HTMLElement | null} */ (heading.nextElementSibling);
    return next?.classList.contains("task-list") ? next : null;
};

/**
 * @param {Element} item
 * @param {string} topic
 * @returns {ListedProblem}
 */
const parseProblem = (item, topic) => {
    const link = /** @type {HTMLAnchorElement | null} */ (queryElement(item, "a"));
    const status = classifyScore(item.querySelector(".task-score")?.getAttribute("class") ?? null);
    return {
        id: link?.getAttribute("href")?.match(/\/task\/(\d+)/)?.[1],
        title: link?.textContent?.trim() || "",
        linkText: link?.innerText ?? "",
        url: link?.href || "",
        topic,
        status,
        solved: status === "solved",
        ...parseSubmissionDetail(queryElement(item, ".detail")?.innerText ?? null),
        html: item.outerHTML,
        tags: [],
    };
};

/**
 * The first <h2> of the page is never a topic. Headings mentioning "General" are reported
 * separately so that they can be hidden.
 *
 * @param {Document} document
 */
export const parseProblemList = (document) => {
    const headings = queryElements(document, "h2");
    /** @type {Topic[]} */
    const topics = [];
    /** @type {HTMLElement[]} */
    const generalHeadings = [];

    headings.forEach((heading, headingIndex) => {
        if (headingIndex === 0) return;
        if (heading.innerText.includes("General")) {
            generalHeadings.push(heading);
            return;
        }
        const taskList = findTaskList(heading);
        if (!taskList) return;

        const firstText = heading.childNodes[0].nodeValue;
        const title = firstText ? firstText.trim() : heading.innerText.trim();
        const problems = Array.from(taskList.children, (item) => parseProblem(item, title));
        topics.push({ heading, taskList, headingIndex, title, problems });
    });

    return { headingCount: headings.length, topics, generalHeadings };
};
