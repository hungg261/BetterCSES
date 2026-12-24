import { placeholderFor, splitOnPlaceholders } from "../../core/translation-text.js";
import { queryElement, queryElements } from "../../ui/dom.js";

const INLINE_TAGS = new Set(["SPAN", "A", "B", "I", "STRONG", "EM", "CODE", "SUB", "SUP", "BR"]);
/** @type {WeakMap<HTMLElement, HTMLElement>} Elements as they were before their first translation. */
const originals = new WeakMap();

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
 * A fresh copy of the untranslated element. The saved copy stays in an inert document and is
 * never turned into text and back, so nothing on the page is reinterpreted as markup.
 *
 * @param {HTMLElement} element
 */
const copyOfOriginal = (element) => {
    let original = originals.get(element);
    if (!original) {
        original = element.ownerDocument.implementation.createHTMLDocument("").importNode(element, true);
        originals.set(element, original);
    }
    return /** @type {HTMLElement} */ (original.cloneNode(true));
};

/**
 * Translates one element from its original content, leaving formulas and code untouched.
 *
 * @param {Document} document
 * @param {HTMLElement} element
 * @param {(text: string) => Promise<string>} translate
 */
const translateElement = async (document, element, translate) => {
    const original = copyOfOriginal(element);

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
