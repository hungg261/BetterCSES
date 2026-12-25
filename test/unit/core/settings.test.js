import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, normalizeSettings } from "../../../src/core/settings.js";

describe("normalizeSettings", () => {
    it.each([undefined, null, "settings", 7, {}])("gives the defaults for %j", (stored) => {
        expect(normalizeSettings(stored)).toEqual(DEFAULT_SETTINGS);
    });

    it("switches nothing off and picks nothing by default", () => {
        expect(DEFAULT_SETTINGS).toEqual({
            quickSubmit: true,
            tags: true,
            tips: true,
            translation: true,
            translateTo: "off",
            submitShortcut: true,
            indent: "4",
            problemNavigation: true,
            backToTop: true,
            dashboardOpen: true,
            flatList: false,
            flatSort: "default",
        });
        expect(Object.isFrozen(DEFAULT_SETTINGS)).toBe(true);
    });

    it("keeps valid values", () => {
        const stored = { tags: false, translateTo: "vi", indent: "tab", flatList: true, flatSort: "solvers" };

        expect(normalizeSettings(stored)).toEqual({ ...DEFAULT_SETTINGS, ...stored });
    });

    it.each([
        ["a value of the wrong kind", { tags: "false", flatList: 1 }],
        ["a language that is not offered", { translateTo: "de" }],
        ["an indent that is not offered", { indent: "8" }],
        ["an indent stored as a number", { indent: 4 }],
        ["a sort order that does not exist", { flatSort: "random" }],
    ])("replaces %s with the default", (_name, stored) => {
        expect(normalizeSettings(stored)).toEqual(DEFAULT_SETTINGS);
    });

    it("drops what is not a setting", () => {
        expect(normalizeSettings({ theme: "dark" })).not.toHaveProperty("theme");
    });
});
