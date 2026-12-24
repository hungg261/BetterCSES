import { queryElement } from "../ui/dom.js";

/**
 * Ctrl/Cmd+Enter submits the form on the page, or opens the submit page.
 *
 * @param {Pick<import("../types").Services, "window" | "document" | "navigate">} deps
 */
export const addSubmitHotkey = ({ window, document, navigate }) => {
    window.addEventListener("keydown", (event) => {
        if (!(event.ctrlKey || event.metaKey) || event.key !== "Enter") return;

        const submitButton = queryElement(document, 'input[type="submit"], button[type="submit"]');
        if (submitButton) {
            event.preventDefault();
            submitButton.click();
            return;
        }

        const submitLink = /** @type {HTMLAnchorElement | null} */ (
            queryElement(document, 'a[href^="/problemset/submit/"]')
        );
        if (submitLink) {
            event.preventDefault();
            navigate(submitLink.href);
        }
    });
};
