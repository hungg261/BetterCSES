// In-place changes to the topic headings of the problem list.

import { sortProblems } from "../../core/problem-sort.js";
import { createElement, elementFromHtml } from "../../ui/dom.js";
import { findTaskList } from "./parse-list.js";
import { sortOptionsHtml } from "./sort-options.js";

/** @typedef {import("../../types").Topic} Topic */

const SORT_SELECT_STYLE =
    "margin-left:10px; font-size: 0.6em; font-weight: normal; vertical-align: middle; cursor: pointer;";

/** @param {HTMLElement[]} headings */
export const hideGeneralSections = (headings) => {
    headings.forEach((heading) => {
        heading.style.display = "none";
        const taskList = findTaskList(heading);
        if (taskList) taskList.style.display = "none";
    });
};

/**
 * @param {Document} document
 * @param {Topic["problems"]} problems
 */
const createSolvedCounter = (document, problems) => {
    const solved = problems.filter((problem) => problem.solved).length;
    const total = problems.length;
    const complete = solved === total && total > 0 ? " \u2705" : "";
    return createElement(document, "div", { className: "ext-topic-stats", text: `Solved: ${solved}/${total}${complete}` });
};

/**
 * @param {Document} document
 * @param {Topic} topic
 */
const createSortSelect = (document, { taskList, problems }) => {
    const select = /** @type {HTMLSelectElement} */ (
        elementFromHtml(document, `<select style="${SORT_SELECT_STYLE}">\n${sortOptionsHtml("\n")}\n</select>`)
    );
    select.className = "ext-topic-sort";
    select.addEventListener("change", () => {
        taskList.innerHTML = sortProblems(problems, select.value)
            .map((problem) => problem.html)
            .join("");
    });
    return select;
};

/**
 * Gives a topic an anchor, a solved counter and a sort control.
 *
 * @param {Document} document
 * @param {Topic} topic
 */
export const decorateTopic = (document, topic) => {
    const { heading, headingIndex, title, problems } = topic;
    heading.innerText = title;
    heading.id = `topic-${headingIndex}`;
    heading.after(createSolvedCounter(document, problems));
    heading.appendChild(createSortSelect(document, topic));
};
