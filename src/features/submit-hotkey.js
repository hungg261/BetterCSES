import { isSubmitShortcut } from "../core/shortcuts.js";
import { queryElement } from "../ui/dom.js";

/**
 * Ctrl/Cmd+Enter submits the form on the page, or opens the submit page.
 *
 * @param {Pick<import("../types").Services, "window" | "document" | "navigate" | "settings">} deps
 */
export const addSubmitHotkey = ({ window, document, navigate, settings }) => {
    window.addEventListener("keydown", (event) => {
        if (!settings.get().submitShortcut || !isSubmitShortcut(event)) return;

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
