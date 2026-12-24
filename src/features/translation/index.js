import { createElement, queryElement } from "../../ui/dom.js";
import { translateStatement } from "./translate-statement.js";

const ORIGINAL_LANGUAGE = "en";
const LANGUAGES = [
    { code: ORIGINAL_LANGUAGE, label: "Original (English)" },
    { code: "vi", label: "Tiếng Việt (Vietnamese)" },
    { code: "zh-CN", label: "中文 (Chinese)" },
    { code: "fr", label: "Français (French)" },
    { code: "ru", label: "Русский (Russian)" },
];

/**
 * Adds the language selector to the problem sidebar. Choosing English reloads the page.
 *
 * @param {Pick<import("../../types").Services, "document" | "translator" | "reload">} deps
 */
export const addTranslationSection = ({ document, translator, reload }) => {
    const sidebar = queryElement(document, ".nav.sidebar");
    if (!sidebar) return;

    const title = createElement(document, "h4", { text: "Translate (Beta)" });
    title.style.margin = "0.1em 0 0.5em 0";

    const select = createElement(document, "select");
    Object.assign(select.style, { width: "100%", padding: "4px", marginBottom: "10px" });
    LANGUAGES.forEach(({ code, label }) => {
        const option = createElement(document, "option", { text: label });
        option.value = code;
        select.appendChild(option);
    });

    select.addEventListener("change", async () => {
        const language = select.value;
        if (language === ORIGINAL_LANGUAGE) {
            reload();
            return;
        }
        select.disabled = true;
        await translateStatement(document, (text) => translator.translate(text, language));
        select.disabled = false;
    });

    const container = createElement(document, "div");
    container.id = "translate-container";
    container.append(createElement(document, "hr"), title, select);
    sidebar.appendChild(container);
};
