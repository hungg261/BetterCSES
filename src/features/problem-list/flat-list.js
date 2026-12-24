// "Flatten problem list": swaps the topics for one sortable list.

import { sortProblems } from "../../core/problem-sort.js";
import { createElement, queryElements } from "../../ui/dom.js";
import { createProblemItem } from "./problem-item.js";
import { sortOptionsHtml } from "./sort-options.js";

/**
 * @param {Document} document
 * @param {import("../../types").ListedProblem[]} problems
 */
export const createFlatList = (document, problems) => {
    const sortSelect = createElement(document, "select", { className: "ext-flat-sort" });
    sortSelect.innerHTML = sortOptionsHtml("");
    const list = createElement(document, "ul", { className: "task-list" });

    const render = () => {
        list.innerHTML = "";
        sortProblems(problems, sortSelect.value).forEach((problem) => {
            const { item } = createProblemItem(document, problem.html, [problem.topic]);
            if (item) list.appendChild(item);
        });
    };
    sortSelect.addEventListener("change", render);

    const container = createElement(document, "div", { className: "ext-flat-container" });
    container.style.display = "none";
    container.append(sortSelect, list);
    return { container, render };
};

/** @param {Document} document */
export const createFlattenSetting = (document) => {
    const checkbox = createElement(document, "input");
    checkbox.type = "checkbox";
    const label = createElement(document, "label", { className: "ext-setting-toggle" });
    label.append(checkbox, "Flatten problem list");

    const settings = createElement(document, "div", { className: "ext-dashboard-settings" });
    settings.appendChild(label);
    return { settings, checkbox };
};

/**
 * Call once the dashboard is on the page, so that the elements to hide can be collected.
 *
 * @param {object} options
 * @param {Document} options.document
 * @param {HTMLInputElement} options.checkbox
 * @param {HTMLElement} options.dashboard
 * @param {HTMLElement} options.tableOfContents
 * @param {ReturnType<typeof createFlatList>} options.flatList
 */
export const bindFlattenToggle = ({ document, checkbox, dashboard, tableOfContents, flatList }) => {
    const firstHeading = document.querySelector("h2");
    const topicView = queryElements(document, "h2, .task-list, .ext-topic-stats").filter(
        (element) => element !== firstHeading && element.style.display !== "none" && !dashboard.contains(element)
    );

    checkbox.addEventListener("change", () => {
        const flat = checkbox.checked;
        topicView.forEach((element) => {
            element.style.display = flat ? "none" : "";
        });
        tableOfContents.style.display = flat ? "none" : "";
        flatList.container.style.display = flat ? "block" : "none";
        if (flat) flatList.render();
    });
};
