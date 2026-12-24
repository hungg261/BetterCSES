/**
 * Canonical, readable dump of a DOM subtree, used to compare what the user sees.
 *
 * Attribute order and inline-style declaration order are normalised, runtime state that
 * is not reflected in attributes (checked, value, focus) is included.
 *
 * Deliberately self-contained: puppeteer stringifies this function and runs it in the page.
 *
 * @param {Element | string} target element, or a CSS selector resolved against `document`
 */
export function serializeDom(target) {
    const root = typeof target === "string" ? document.querySelector(target) : target;
    if (!root) return `<missing ${String(target)}>`;

    const lines = [];
    const collapse = (value) => value.replace(/\s+/g, " ");

    const describe = (element) => {
        const tag = element.localName;
        const attributes = Array.from(element.attributes, ({ name, value }) => {
            if (name !== "style") return `${name}="${value}"`;
            // Chrome versions write a transparent `background` back in two ways, so record one.
            const declarations = value
                .split(";")
                .map((part) => part.trim())
                .filter(Boolean)
                .map((part) => (part === "background: transparent" ? "background: none" : part))
                .sort();
            return `style="${declarations.join("; ")}"`;
        });
        if (tag === "input" && element.type === "checkbox" && element.checked) attributes.push("prop:checked");
        if (tag === "select" || tag === "textarea" || (tag === "input" && element.type === "text")) {
            attributes.push(`prop:value=${JSON.stringify(element.value)}`);
        }
        if (tag !== "body" && element === element.ownerDocument.activeElement) attributes.push("prop:focused");
        return [tag, ...attributes.sort()].join(" ");
    };

    const walk = (element, depth) => {
        const pad = "  ".repeat(depth);
        const keepWhitespace = element.localName === "pre" || element.localName === "textarea";
        lines.push(`${pad}<${describe(element)}>`);
        let text = "";
        const flushText = () => {
            if (text !== "") lines.push(`${pad}  ${JSON.stringify(keepWhitespace ? text : collapse(text))}`);
            text = "";
        };
        for (const child of element.childNodes) {
            if (child.nodeType === 3) {
                text += child.textContent;
            } else if (child.nodeType === 1) {
                flushText();
                walk(child, depth + 1);
            }
        }
        flushText();
    };

    walk(root, 0);
    return lines.join("\n");
}
