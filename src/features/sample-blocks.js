import { bindCopyButton } from "../ui/copy-button.js";
import { createElement, queryElements } from "../ui/dom.js";

const SAMPLE_HEADING = /^(Input|Output):?$/i;

/**
 * Frames every sample block with a header naming it and a copy button.
 *
 * @param {Pick<import("../types").Services, "document" | "copyText">} deps
 */
export const formatSampleBlocks = ({ document, copyText }) => {
    queryElements(document, ".content pre").forEach((pre) => {
        let name = "Data";
        const previous = /** @type {HTMLElement | null} */ (pre.previousElementSibling);
        if (previous && SAMPLE_HEADING.test(previous.innerText.trim())) {
            name = previous.innerText.replace(":", "").trim();
            previous.style.display = "none";
        }

        const copyButton = createElement(document, "button", { text: "Copy" });
        Object.assign(copyButton.style, { cursor: "pointer", border: "none", background: "transparent" });
        bindCopyButton({
            trigger: copyButton,
            getText: () => pre.innerText,
            idleText: "Copy",
            copiedText: "Copied!",
            resetAfterMs: 2000,
            copyText,
        });

        const header = createElement(document, "div", { className: "ext-pre-header" });
        header.append(createElement(document, "span", { text: name }), copyButton);
        const wrapper = createElement(document, "div", { className: "ext-pre-wrapper" });
        pre.replaceWith(wrapper);
        wrapper.append(header, pre);
        Object.assign(pre.style, { margin: "0", border: "none", padding: "12px", backgroundColor: "transparent" });
    });
};
