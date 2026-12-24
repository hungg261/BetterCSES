/**
 * Lists what still looks light among the things the extension added and the submit form controls
 * it restyles: bright backgrounds, including a file input's button, and checkboxes left in the
 * light colour scheme. Meant for dark mode.
 *
 * Deliberately self-contained: puppeteer stringifies this function and runs it in the page.
 *
 * @returns {string[]} one line per light element, empty when all are dark
 */
export function findLightSurfaces() {
    const CHECKED = [
        '[class^="ext-"]',
        '[class*=" ext-"]',
        "#translate-container",
        ".nav.sidebar > div",
        "#code",
        'button[title="Back to Top"]',
        'button[title$="Problem"]',
        "#lang",
        "#option",
        'input[type="file"]',
    ].join(", ");

    const isLight = (color) => {
        const [r, g, b, alpha = 1] = color.match(/[\d.]+/g).map(Number);
        return alpha > 0.5 && (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.5;
    };

    const elements = new Set();
    document.querySelectorAll(CHECKED).forEach((root) => {
        [root, ...root.querySelectorAll("*")].forEach((element) => elements.add(element));
    });

    const light = [];
    for (const element of elements) {
        const file = element.localName === "input" && element.type === "file";
        const style = getComputedStyle(element, file ? "::file-selector-button" : null);
        const checkbox = element.localName === "input" && element.type === "checkbox";
        if (checkbox ? style.colorScheme.includes("dark") : !isLight(style.backgroundColor)) continue;
        light.push(
            [element.localName + (element.id ? `#${element.id}` : ""), ...element.classList].join(".") +
                (element.title ? ` "${element.title}"` : "") +
                (checkbox ? " (light checkbox)" : `${file ? " button" : ""} ${style.backgroundColor}`)
        );
    }
    return [...new Set(light)];
}
