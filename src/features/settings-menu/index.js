// The button in the bottom left corner of every page, and the settings panel it opens.

import { TRANSLATION_LANGUAGES } from "../../core/languages.js";
import { DEFAULT_SETTINGS, INDENT_CHOICES, NO_TRANSLATION } from "../../core/settings.js";
import { isSettingsShortcut } from "../../core/shortcuts.js";
import { createFloatingButton } from "../../ui/floating-button.js";
import { createSettingsPanel } from "./panel.js";

const HINT = "Alt+, settings \u00b7 Alt+Q Quick Submit";

/** @type {import("./panel.js").Group[]} */
const GROUPS = [
    {
        title: "Problem page",
        rows: [
            { key: "quickSubmit", label: "Quick Submit below the statement" },
            { key: "tags", label: "Tags in the sidebar" },
            { key: "tips", label: "Tips in the sidebar" },
            { key: "translation", label: "Translate box in the sidebar" },
            {
                key: "translateTo",
                label: "Translate every task",
                choices: [
                    { value: NO_TRANSLATION, label: "Off" },
                    ...TRANSLATION_LANGUAGES.map(({ code, name }) => ({ value: code, label: name })),
                ],
            },
        ],
    },
    {
        title: "Code and submitting",
        rows: [
            { key: "submitShortcut", label: "Ctrl+Enter submits" },
            { key: "indent", label: "Tab in Quick Submit", choices: INDENT_CHOICES },
        ],
    },
    {
        title: "Navigation",
        rows: [
            { key: "problemNavigation", label: "Previous and next buttons" },
            { key: "backToTop", label: "Back to Top button" },
        ],
    },
    {
        title: "Problem list",
        rows: [
            { key: "dashboardOpen", label: "Dashboard open by default" },
            { key: "flatList", label: "Flat problem list" },
        ],
    },
];

/** @param {Pick<import("../../types").Services, "window" | "document" | "settings">} deps */
export const addSettingsMenu = ({ window, document, settings }) => {
    /** @type {ReturnType<typeof createSettingsPanel> | null} built when first opened */
    let panel = null;

    const button = createFloatingButton(document, {
        symbol: "\u2699\ufe0e",
        title: "BetterCSES settings (Alt+,)",
        onClick: () => toggle(),
        style: { position: "fixed", bottom: "30px", left: "30px", zIndex: "10000" },
    });
    button.type = "button";
    button.classList.add("ext-settings-button");
    button.setAttribute("aria-label", "BetterCSES settings");
    button.setAttribute("aria-expanded", "false");
    document.body.appendChild(button);

    const isOpen = () => panel !== null && !panel.root.hidden;

    const close = () => {
        if (!panel || panel.root.hidden) return;
        const hadFocus = panel.root.contains(document.activeElement);
        panel.root.hidden = true;
        button.setAttribute("aria-expanded", "false");
        if (hadFocus) button.focus();
    };

    const build = () => {
        const created = createSettingsPanel(document, {
            groups: GROUPS,
            hint: HINT,
            onChange: (patch) => settings.set(patch),
            onReset: () => settings.set({ ...DEFAULT_SETTINGS }),
            onClose: close,
        });
        settings.subscribe(created.show);
        document.body.appendChild(created.root);
        return created;
    };

    const open = () => {
        panel ??= build();
        panel.show(settings.get());
        panel.root.hidden = false;
        button.setAttribute("aria-expanded", "true");
        panel.root.focus({ preventScroll: true });
        // Another tab may have changed something since this page was loaded.
        settings.load().catch((error) => console.error("BetterCSES: the settings could not be read", error));
    };

    const toggle = () => (isOpen() ? close() : open());

    window.addEventListener("keydown", (event) => {
        if (isSettingsShortcut(event)) {
            event.preventDefault();
            toggle();
        } else if (event.key === "Escape") {
            close();
        }
    });
    document.addEventListener("mousedown", (event) => {
        if (!panel || panel.root.hidden) return;
        const target = /** @type {Node} */ (event.target);
        if (!panel.root.contains(target) && !button.contains(target)) close();
    });
};
