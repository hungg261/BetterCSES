// "Browse problems by tag": filter the problem list by tags and pick a random one.

import {
    collectTags,
    excludeSolvedProblems,
    filterByTags,
    formatProblemCount,
    formatRandomPrompt,
    pickRandom,
} from "../../core/tag-filter.js";
import { createElement } from "../../ui/dom.js";
import { createProblemItem } from "./problem-item.js";

/** @typedef {import("../../types").ListedProblem} ListedProblem */
/** @typedef {Pick<import("../../types").Services, "document" | "metadata" | "confirm" | "navigate" | "random">} Deps */

/**
 * @param {Document} document
 * @param {string} text
 * @param {(checked: boolean) => void} onChange
 */
const createCheckboxLabel = (document, text, onChange) => {
    const checkbox = createElement(document, "input");
    checkbox.type = "checkbox";
    checkbox.addEventListener("change", () => onChange(checkbox.checked));
    const label = createElement(document, "label");
    label.append(checkbox, text);
    return { label, checkbox };
};

/**
 * @param {Document} document
 * @param {string} text
 */
const createActionButton = (document, text) => {
    const button = createElement(document, "button", { className: "ext-tag-random", text });
    button.type = "button";
    return button;
};

/**
 * Tags are only downloaded once the section is opened.
 *
 * @param {Deps} deps
 * @param {ListedProblem[]} problems
 */
export const createTagBrowser = ({ document, metadata, confirm, navigate, random }, problems) => {
    /** @type {Set<string>} */
    const selectedTags = new Set();
    let taggedProblems = problems;
    let loaded = false;

    const excludeSolved = createCheckboxLabel(document, "Exclude solved problems", () => {
        if (!loaded) return;
        renderOptions();
        renderResults();
    });
    excludeSolved.label.className = "ext-tag-exclude";

    const tagFilter = createElement(document, "div", { className: "ext-tag-filter" });
    tagFilter.setAttribute("role", "group");
    tagFilter.setAttribute("aria-label", "Filter problems by tags");
    const clearButton = createActionButton(document, "Clear tags");
    clearButton.hidden = true;
    const randomButton = createActionButton(document, "Random problem");
    randomButton.disabled = true;
    const status = createElement(document, "p", {
        className: "ext-tag-result-count",
        text: "Open this section to load tags.",
    });
    const results = createElement(document, "ul", { className: "task-list ext-tag-results" });

    const availableProblems = () => excludeSolvedProblems(taggedProblems, excludeSolved.checkbox.checked);
    const matchingProblems = () => filterByTags(availableProblems(), selectedTags);
    const syncClearButton = () => {
        clearButton.hidden = selectedTags.size === 0;
    };

    const renderResults = () => {
        const matching = matchingProblems();
        status.textContent = formatProblemCount(matching.length);
        results.replaceChildren();
        matching.forEach((problem) => {
            const { item, link } = createProblemItem(document, problem.html, problem.tags);
            if (item && link) results.appendChild(item);
        });
    };

    const renderOptions = () => {
        const available = availableProblems();
        const tags = collectTags(available);
        [...selectedTags].filter((tag) => !tags.includes(tag)).forEach((tag) => selectedTags.delete(tag));

        tagFilter.replaceChildren();
        tags.forEach((tag) => {
            const { label, checkbox } = createCheckboxLabel(document, tag, (checked) => {
                if (checked) selectedTags.add(tag);
                else selectedTags.delete(tag);
                syncClearButton();
                renderResults();
            });
            label.className = "ext-tag-option";
            checkbox.value = tag;
            checkbox.checked = selectedTags.has(tag);
            tagFilter.appendChild(label);
        });
        syncClearButton();
        randomButton.disabled = available.length === 0;
    };

    const load = async () => {
        if (loaded) return;
        status.textContent = "Loading tags...";
        try {
            taggedProblems = await Promise.all(
                problems.map(async (problem) =>
                    problem.id ? { ...problem, tags: await metadata.getTags(problem.id) } : problem
                )
            );
            renderOptions();
            loaded = true;
            renderResults();
        } catch (error) {
            console.error("Unable to load problem tags:", error);
            status.textContent = "Could not load problem tags. Please try reloading the page.";
        }
    };

    clearButton.addEventListener("click", () => {
        selectedTags.clear();
        tagFilter.querySelectorAll("input").forEach((checkbox) => {
            checkbox.checked = false;
        });
        syncClearButton();
        renderResults();
    });

    randomButton.addEventListener("click", () => {
        const candidates = matchingProblems().filter((problem) => problem.url);
        if (candidates.length === 0) {
            status.textContent = "No problems match the selected tags.";
            return;
        }
        const problem = pickRandom(candidates, random);
        if (confirm(formatRandomPrompt(problem))) navigate(problem.url);
    });

    const settings = createElement(document, "div", { className: "ext-tag-settings" });
    settings.appendChild(excludeSolved.label);
    const controls = createElement(document, "div", { className: "ext-tag-controls" });
    controls.append(tagFilter, clearButton, randomButton);

    const section = createElement(document, "details", { className: "ext-tag-browser" });
    section.append(
        createElement(document, "summary", { text: "Browse problems by tag" }),
        settings,
        controls,
        status,
        results
    );
    section.addEventListener("toggle", () => {
        if (section.open) load();
    });
    return section;
};
