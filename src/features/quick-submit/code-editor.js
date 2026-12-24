import { indentation } from "../../core/indent.js";

/**
 * @param {Document} document
 * @param {HTMLTextAreaElement} textarea
 * @param {number} start
 * @param {number} end
 * @param {string} text
 */
const replaceRange = (document, textarea, start, end, text) => {
    textarea.setSelectionRange(start, end);
    // Deprecated, but still the only way to edit a text box that leaves Ctrl+Z working.
    if (document.execCommand?.("insertText", false, text)) return;
    textarea.setRangeText(text, start, end, "end");
    textarea.dispatchEvent(new Event("input"));
};

/**
 * Makes Tab indent instead of leaving the box. Shift+Tab still moves to the previous control, so
 * the keyboard is never trapped.
 *
 * @param {Document} document
 * @param {HTMLTextAreaElement} textarea
 * @param {() => string} getPreference what Tab should type, asked on every press
 */
export const enableTabIndent = (document, textarea, getPreference) => {
    textarea.addEventListener("keydown", (event) => {
        if (event.key !== "Tab" || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
        event.preventDefault();

        const { start, end, text, selection } = indentation(
            textarea.value,
            textarea.selectionStart,
            textarea.selectionEnd,
            getPreference()
        );
        replaceRange(document, textarea, start, end, text);
        textarea.setSelectionRange(...selection);
    });
};
