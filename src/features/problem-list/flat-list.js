// "Flatten problem list": swaps the topics for one sortable list.

import { sortProblems } from "../../core/problem-sort.js";
import { createElement, queryElements } from "../../ui/dom.js";
import { createProblemItem } from "./problem-item.js";
import { sortOptionsHtml } from "./sort-options.js";

/**
 * @param {Document} document
 * @param {import("../../types").ListedProblem[]} problems
 * @param {(sort: string) => void} onSort called when the visitor picks an order
 */
export const createFlatList = (document, problems, onSort) => {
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
    sortSelect.addEventListener("change", () => {
        render();
        onSort(sortSelect.value);
    });

    const container = createElement(document, "div", { className: "ext-flat-container" });
    container.style.display = "none";
    container.append(sortSelect, list);

    /** @param {string} sort an order chosen earlier */
    const sortBy = (sort) => {
        if (sortSelect.value === sort) return;
        sortSelect.value = sort;
        if (container.style.display !== "none") render();
    };
    return { container, render, sortBy };
};

/** @param {Document} document */
export const createFlattenSetting = (document) => {
    const checkbox = createElement(document, "input");
    checkbox.type = "checkbox";
    const label = createElement(document, "label", { className: "ext-setting-toggle" });
    label.append(checkbox, "Flatten problem list");

    const container = createElement(document, "div", { className: "ext-dashboard-settings" });
    container.appendChild(label);
    return { container, checkbox };
};

/**
 * Call once the dashboard is on the page, so that the elements to hide can be collected.
 *
 * @param {object} options
 * @param {Document} options.document
 * @param {HTMLElement} options.dashboard
 * @param {HTMLElement} options.tableOfContents
 * @param {ReturnType<typeof createFlatList>} options.flatList
 * @returns {(flat: boolean) => void} switches between the topics and the flat list
 */
export const createListSwitch = ({ document, dashboard, tableOfContents, flatList }) => {
    const firstHeading = document.querySelector("h2");
    const topicView = queryElements(document, "h2, .task-list, .ext-topic-stats").filter(
        (element) => element !== firstHeading && element.style.display !== "none" && !dashboard.contains(element)
    );

    return (flat) => {
        topicView.forEach((element) => {
            element.style.display = flat ? "none" : "";
        });
        tableOfContents.style.display = flat ? "none" : "";
        flatList.container.style.display = flat ? "block" : "none";
        if (flat) flatList.render();
    };
};
