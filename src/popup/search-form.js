import { resolveSearchTarget } from "../core/search-target.js";
import { requireElement } from "../ui/dom.js";

/**
 * Wires the popup's search box.
 *
 * @param {object} deps
 * @param {Document} deps.document
 * @param {(url: string) => unknown} deps.openTab
 */
export const initSearchForm = ({ document, openTab }) => {
    const input = /** @type {HTMLInputElement} */ (requireElement(document, "#problemInput"));
    const button = requireElement(document, "#searchBtn");

    const search = () => {
        const target = resolveSearchTarget(input.value);
        if (target) openTab(target);
    };

    button.addEventListener("click", search);
    input.addEventListener("keypress", (event) => {
        if (event.key === "Enter") search();
    });
};
