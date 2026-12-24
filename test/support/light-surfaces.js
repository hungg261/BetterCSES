/**
 * Lists what the extension added that still looks light: boxes with a bright background, and
 * checkboxes left in the light colour scheme. Meant for dark mode.
 *
 * Deliberately self-contained: puppeteer stringifies this function and runs it in the page.
 *
 * @returns {string[]} one line per light element, empty when all are dark
 */
export function findLightSurfaces() {
    const ADDED = [
        '[class^="ext-"]',
        '[class*=" ext-"]',
        "#translate-container",
        ".nav.sidebar > div",
        "#code",
        'button[title="Back to Top"]',
        'button[title$="Problem"]',
    ].join(", ");

    const isLight = (color) => {
        const [r, g, b, alpha = 1] = color.match(/[\d.]+/g).map(Number);
        return alpha > 0.5 && (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.5;
    };

    const elements = new Set();
    document.querySelectorAll(ADDED).forEach((root) => {
        [root, ...root.querySelectorAll("*")].forEach((element) => elements.add(element));
    });

    const light = [];
    for (const element of elements) {
        const style = getComputedStyle(element);
        const checkbox = element.localName === "input" && element.type === "checkbox";
        if (checkbox ? style.colorScheme.includes("dark") : !isLight(style.backgroundColor)) continue;
        light.push(
            [element.localName, ...element.classList].join(".") +
                (element.title ? ` "${element.title}"` : "") +
                (checkbox ? " (light checkbox)" : ` ${style.backgroundColor}`)
        );
    }
    return [...new Set(light)];
}
