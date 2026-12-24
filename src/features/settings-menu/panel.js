// The markup of the settings panel. It uses no <h2>, which the problem list reads as a topic.

import { createElement, fillSelect } from "../../ui/dom.js";

/** @typedef {import("../../types").Settings} Settings */
/**
 * @typedef {object} Row
 * @property {keyof Settings} key
 * @property {string} label
 * @property {{ value: string, label: string }[]} [choices] makes it a dropdown instead of a checkbox
 */
/** @typedef {{ title: string, rows: Row[] }} Group */

/**
 * @param {Document} document
 * @param {Row} row
 * @param {(patch: Partial<Settings>) => void} onChange
 * @returns {{ element: HTMLElement, show: (settings: Readonly<Settings>) => void }}
 */
const createRow = (document, { key, label, choices }, onChange) => {
    const element = createElement(document, "label", { className: "ext-settings-row" });

    if (choices) {
        const select = createElement(document, "select");
        select.dataset.setting = key;
        fillSelect(document, select, choices);
        select.addEventListener("change", () => onChange({ [key]: select.value }));
        element.append(label, select);
        return { element, show: (settings) => (select.value = String(settings[key])) };
    }

    const checkbox = createElement(document, "input");
    checkbox.type = "checkbox";
    checkbox.dataset.setting = key;
    checkbox.addEventListener("change", () => onChange({ [key]: checkbox.checked }));
    element.append(checkbox, label);
    return { element, show: (settings) => (checkbox.checked = Boolean(settings[key])) };
};

/**
 * @param {Document} document
 * @param {object} options
 * @param {Group[]} options.groups
 * @param {string} options.hint
 * @param {(patch: Partial<Settings>) => void} options.onChange
 * @param {() => void} options.onReset
 * @param {() => void} options.onClose
 */
export const createSettingsPanel = (document, { groups, hint, onChange, onReset, onClose }) => {
    const root = createElement(document, "div", { className: "ext-settings" });
    root.id = "ext-settings";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-label", "BetterCSES settings");
    root.tabIndex = -1;
    root.hidden = true;

    /** @param {string} text @param {string} className @param {string} title */
    const createButton = (text, className, title) => {
        const button = createElement(document, "button", { className, text });
        button.type = "button";
        button.title = title;
        return button;
    };
    const close = createButton("\u2715", "ext-settings-close", "Close (Esc)");
    close.addEventListener("click", onClose);
    const reset = createButton("Reset", "ext-settings-reset", "Restore the default settings");
    reset.addEventListener("click", onReset);

    const head = createElement(document, "div", { className: "ext-settings-head" });
    head.append(createElement(document, "span", { text: "BetterCSES settings" }), close);
    root.appendChild(head);

    const rows = groups.flatMap(({ title, rows: groupRows }) => {
        const group = createElement(document, "div", { className: "ext-settings-group" });
        group.setAttribute("role", "group");
        group.setAttribute("aria-label", title);
        const created = groupRows.map((row) => createRow(document, row, onChange));
        group.append(
            createElement(document, "div", { className: "ext-settings-title", text: title }),
            ...created.map(({ element }) => element)
        );
        root.appendChild(group);
        return created;
    });

    const foot = createElement(document, "div", { className: "ext-settings-foot" });
    foot.append(createElement(document, "span", { className: "ext-settings-hint", text: hint }), reset);
    root.appendChild(foot);

    /** @param {Readonly<Settings>} settings */
    const show = (settings) => rows.forEach((row) => row.show(settings));
    return { root, show };
};
