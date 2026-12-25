import { describe, expect, it } from "vitest";
import { isQuickSubmitShortcut, isSubmitShortcut } from "../../../src/core/shortcuts.js";

const press = (keys) => ({ altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, key: "", code: "", ...keys });

describe("submit shortcut", () => {
    it.each([{ ctrlKey: true }, { metaKey: true }, { ctrlKey: true, shiftKey: true }])("is Enter with %o", (modifier) => {
        expect(isSubmitShortcut(press({ key: "Enter", ...modifier }))).toBe(true);
    });

    it.each([{ key: "Enter" }, { key: "Enter", altKey: true }, { key: "Enter", shiftKey: true }, { key: "s", ctrlKey: true }])(
        "is not %o",
        (keys) => {
            expect(isSubmitShortcut(press(keys))).toBe(false);
        }
    );
});

describe("quick submit shortcut", () => {
    it.each([
        ["Alt+Q", { key: "q", code: "KeyQ" }],
        ["Alt+Q with Caps Lock on", { key: "Q", code: "KeyQ" }],
        ["Option+Q on a Mac, which types a ligature", { key: "œ", code: "KeyQ" }],
        ["Alt+Q on a Russian layout", { key: "й", code: "KeyQ" }],
        ["the key labelled Q on AZERTY", { key: "q", code: "KeyA" }],
    ])("accepts %s", (_name, keys) => {
        expect(isQuickSubmitShortcut(press({ altKey: true, ...keys }))).toBe(true);
    });

    it.each([
        ["Q on its own", { key: "q", code: "KeyQ" }],
        ["AltGr+Q, which Windows reports as Ctrl+Alt", { altKey: true, ctrlKey: true, key: "@", code: "KeyQ" }],
        ["Cmd+Option+Q", { altKey: true, metaKey: true, key: "q", code: "KeyQ" }],
        ["Alt+Shift+Q", { altKey: true, shiftKey: true, key: "Q", code: "KeyQ" }],
        ["Alt+A on AZERTY, where that key sits", { altKey: true, key: "a", code: "KeyQ" }],
        ["another Alt combination", { altKey: true, key: "w", code: "KeyW" }],
    ])("rejects %s", (_name, keys) => {
        expect(isQuickSubmitShortcut(press(keys))).toBe(false);
    });
});
