/**
 * Lists the texts added by the extension that are hard to read: contrast below 3:1 against what
 * is behind them, the WCAG minimum for large text and controls.
 *
 * Deliberately self-contained: puppeteer stringifies this function and runs it in the page.
 *
 * @returns {string[]} one line per unreadable element, empty when all are fine
 */
export function findLowContrastText() {
    const ADDED = [
        '[class^="ext-"]',
        '[class*=" ext-"]',
        "#translate-container",
        ".nav.sidebar > div",
        "#code",
        'button[title="Back to Top"]',
        'button[title$="Problem"]',
    ].join(", ");

    const channels = (color) => {
        const [r, g, b, alpha = 1] = color.match(/[\d.]+/g).map(Number);
        return { rgb: [r, g, b], alpha };
    };
    const over = ({ rgb, alpha }, below) => rgb.map((value, i) => value * alpha + below[i] * (1 - alpha));
    const background = (element) => {
        const layers = [];
        for (let node = element; node; node = node.parentElement) {
            layers.push(channels(getComputedStyle(node).backgroundColor));
        }
        return layers.reduceRight((below, layer) => over(layer, below), [255, 255, 255]);
    };
    const luminance = (rgb) => {
        const [r, g, b] = rgb.map((value) => {
            const v = value / 255;
            return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a, b) => {
        const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
        return (high + 0.05) / (low + 0.05);
    };
    const hasOwnText = (element) =>
        element.localName === "textarea" ||
        [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim() !== "");

    const elements = new Set();
    document.querySelectorAll(ADDED).forEach((root) => {
        [root, ...root.querySelectorAll("*")].filter(hasOwnText).forEach((element) => elements.add(element));
    });

    const unreadable = [];
    for (const element of elements) {
        if (!element.checkVisibility()) continue;
        const behind = background(element);
        const ratio = contrast(over(channels(getComputedStyle(element).color), behind), behind);
        if (ratio >= 3) continue;
        const name = [element.localName, ...element.classList].join(".");
        unreadable.push(`${name} ${JSON.stringify(element.textContent.trim().slice(0, 30))} ${ratio.toFixed(2)}:1`);
    }
    return unreadable;
}
