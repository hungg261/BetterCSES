import { createElement } from "./dom.js";

const BASE_STYLE = {
    width: "40px",
    height: "40px",
    backgroundColor: "#e9ecef",
    color: "#000",
    border: "1px solid #000",
    borderRadius: "0",
    fontSize: "20px",
    cursor: "pointer",
    padding: "0",
    boxSizing: "border-box",
    textAlign: "center",
    lineHeight: "38px",
};

/**
 * Square button used for the controls that float over the page. Its colours are set inline; the
 * class is what lets ui/styles.js change them in dark mode.
 *
 * @param {Document} document
 * @param {object} options
 * @param {string} options.symbol
 * @param {string} options.title
 * @param {() => void} options.onClick
 * @param {Partial<CSSStyleDeclaration>} [options.style] added to the common style
 */
export const createFloatingButton = (document, { symbol, title, onClick, style = {} }) => {
    const button = createElement(document, "button", { className: "ext-floating-button", text: symbol });
    button.title = title;
    Object.assign(button.style, BASE_STYLE, style);
    button.addEventListener("click", onClick);
    return button;
};
