// The "Tags" and "Tips" sections of the problem sidebar.

import { getProblemId } from "../core/routes.js";
import { createElement, queryElement } from "../ui/dom.js";
import { appendSidebarSection } from "../ui/sidebar-section.js";

/** @typedef {Pick<import("../types").Services, "document" | "pathname" | "metadata">} Deps */

const TAG_LIST_STYLE = { marginTop: "10px", padding: "0", display: "flex", flexWrap: "wrap", gap: "6px" };
const TAG_STYLE = {
    listStyle: "none",
    backgroundColor: "#f3f4f6",
    color: "#d63384",
    padding: "2px 6px",
    borderRadius: "4px",
    fontSize: "0.9em",
    border: "1px solid #d1d5db",
};

/**
 * @param {Document} document
 * @param {string[]} items
 * @param {Partial<CSSStyleDeclaration>} listStyle
 * @param {Partial<CSSStyleDeclaration>} [itemStyle]
 * @param {string} [itemClass] what ui/styles.js needs to change inline colours in dark mode
 */
const createList = (document, items, listStyle, itemStyle = {}, itemClass = "") => {
    const list = createElement(document, "ul");
    Object.assign(list.style, listStyle);
    items.forEach((text) => {
        const item = createElement(document, "li", { className: itemClass, text });
        Object.assign(item.style, itemStyle);
        list.appendChild(item);
    });
    return list;
};

/**
 * @param {Deps} deps
 * @param {object} section
 * @param {string} section.title
 * @param {string} section.titleMargin
 * @param {string} section.className
 * @param {(problemId: string) => Promise<string[]>} section.load
 * @param {(items: string[]) => HTMLElement} section.render
 */
const addSection = async ({ document, pathname }, { title, titleMargin, className, load, render }) => {
    const sidebar = queryElement(document, ".nav.sidebar");
    const problemId = getProblemId(pathname);
    if (!sidebar || !problemId) return;

    const items = await load(problemId);
    const details = appendSidebarSection(document, sidebar, { title, titleMargin, className });
    details.appendChild(items.length === 0 ? createElement(document, "p", { text: `No ${title}` }) : render(items));
};

/** @param {Deps} deps */
export const addTagsSection = (deps) =>
    addSection(deps, {
        title: "Tags",
        titleMargin: "0.1em 0 0.5em 0",
        className: "ext-tags",
        load: deps.metadata.getTags,
        render: (tags) => createList(deps.document, tags, TAG_LIST_STYLE, TAG_STYLE, "ext-tag-pill"),
    });

/** @param {Deps} deps */
export const addTipsSection = (deps) =>
    addSection(deps, {
        title: "Tips",
        titleMargin: "0.6em 0 0.5em 0",
        className: "ext-tips",
        load: deps.metadata.getTips,
        render: (tips) => createList(deps.document, tips, { marginTop: "8px" }),
    });
