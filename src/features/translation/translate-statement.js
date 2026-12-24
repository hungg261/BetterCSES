import { placeholderFor, splitOnPlaceholders } from "../../core/translation-text.js";
import { queryElement, queryElements } from "../../ui/dom.js";

const INLINE_TAGS = new Set(["SPAN", "A", "B", "I", "STRONG", "EM", "CODE", "SUB", "SUP", "BR"]);
const ORIGINAL_ATTRIBUTE = "data-original-html";

/**
 * Wraps text and inline elements sitting directly in the statement into paragraphs,
 * so that they are picked up for translation.
 *
 * @param {Document} document
 * @param {Element} statement
 */
export const wrapLooseInlineContent = (document, statement) => {
    /** @type {HTMLParagraphElement | null} */
    let paragraph = null;
    Array.from(statement.childNodes).forEach((node) => {
        const isText = node.nodeType === Node.TEXT_NODE;
        const isElement = node.nodeType === Node.ELEMENT_NODE;
        const isInline = isElement && INLINE_TAGS.has(/** @type {Element} */ (node).tagName.toUpperCase());

        if (isInline || (isText && (paragraph || node.textContent?.trim()))) {
            if (!paragraph) {
                paragraph = document.createElement("p");
                statement.insertBefore(paragraph, node);
            }
            paragraph.appendChild(node);
        } else if (isElement) {
            paragraph = null;
        }
    });
};

/**
 * Translates one element from its original markup, leaving formulas and code untouched.
 *
 * @param {Document} document
 * @param {Element} element
 * @param {(text: string) => Promise<string>} translate
 */
const translateElement = async (document, element, translate) => {
    if (!element.hasAttribute(ORIGINAL_ATTRIBUTE)) element.setAttribute(ORIGINAL_ATTRIBUTE, element.innerHTML);
    const original = new DOMParser().parseFromString(
        element.getAttribute(ORIGINAL_ATTRIBUTE) ?? "",
        "text/html"
    ).body;

    const protectedNodes = Array.from(original.querySelectorAll(".math, code"));
    protectedNodes.forEach((node, index) => node.replaceWith(document.createTextNode(placeholderFor(index))));

    const text = original.innerText;
    if (text.trim().length === 0) return;

    const segments = splitOnPlaceholders(await translate(text));
    element.textContent = "";
    segments.forEach((segment) => {
        if ("protectedIndex" in segment) {
            const node = protectedNodes[segment.protectedIndex];
            if (node) element.appendChild(node.cloneNode(true));
        } else if (segment.text) {
            element.appendChild(document.createTextNode(segment.text));
        }
    });
};

/**
 * Translates the paragraphs and list items of the page, one after another from the top.
 *
 * @param {Document} document
 * @param {(text: string) => Promise<string>} translate
 */
export const translateStatement = async (document, translate) => {
    const statement = queryElement(document, ".content .md");
    if (statement) wrapLooseInlineContent(document, statement);

    const content = /** @type {Element} */ (queryElement(document, ".content"));
    for (const element of queryElements(content, "p, li:not(.nav li)")) {
        if (element.closest(".sidebar")) continue;
        await translateElement(document, element, translate);
    }
};
