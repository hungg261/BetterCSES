import { bindCopyButton } from "../ui/copy-button.js";
import { createElement, elementFromHtml, queryElement } from "../ui/dom.js";

const IDLE_TEXT = "Copy to clipboard";

/**
 * "Copy to clipboard" for submitted and shared code, in the page's action bar when it has one.
 *
 * @param {Pick<import("../types").Services, "document" | "copyText">} deps
 */
export const addCopySubmissionButton = ({ document, copyText }) => {
    const code = queryElement(document, "pre.prettyprint") || queryElement(document, ".content pre");
    if (!code) return;

    const copyOptions = {
        getText: () => code.innerText,
        idleText: IDLE_TEXT,
        copiedText: "Copied! :)",
        resetAfterMs: 1000,
        copyText,
    };

    const actionBar = queryElement(document, ".content .nav");
    if (actionBar) {
        const item = elementFromHtml(document, `<li style="cursor: pointer;"> <a>${IDLE_TEXT}</a> </li>`);
        bindCopyButton({ ...copyOptions, trigger: item, label: /** @type {HTMLElement} */ (queryElement(item, "a")) });
        actionBar.appendChild(item);
        actionBar.style.marginBottom = "10px";
        code.before(actionBar);
        return;
    }

    const link = createElement(document, "a", { className: "ext-copy-link", text: IDLE_TEXT });
    Object.assign(link.style, { cursor: "pointer", fontWeight: "bold", color: "#0066cc" });
    bindCopyButton({ ...copyOptions, trigger: link });

    const bar = createElement(document, "div");
    Object.assign(bar.style, {
        display: "flex",
        justifyContent: "flex-end",
        marginBottom: "8px",
        fontFamily: "sans-serif",
        fontSize: "0.9em",
    });
    bar.appendChild(link);
    code.before(bar);
};
