import { beforeEach, describe, expect, it } from "vitest";
import { DARK_MODE } from "../../src/ui/styles.js";
import { listPage } from "../support/fixtures.js";
import { usePage } from "../support/page.js";

const isDark = () => document.documentElement.matches(DARK_MODE);
const setRel = (id, rel) => document.getElementById(id).setAttribute("rel", rel);

describe("dark mode detection", () => {
    beforeEach(() => usePage(listPage()));

    it("is off on a page served in light mode", () => {
        expect(isDark()).toBe(false);
    });

    it("is on when the server renders the dark stylesheet as the active one", () => {
        setRel("styles", "stylesheet alternate");
        setRel("styles-dark", "stylesheet ");

        expect(isDark()).toBe(true);
    });

    it("follows the theme toggle, which first enables both stylesheets", () => {
        setRel("styles-dark", "stylesheet");
        setRel("styles", "stylesheet alternate");
        expect(isDark()).toBe(true);

        setRel("styles", "stylesheet");
        setRel("styles-dark", "stylesheet alternate");
        expect(isDark()).toBe(false);
    });

    it("is off on a page without the theme stylesheets", () => {
        usePage("<p>Plain</p>");

        expect(isDark()).toBe(false);
    });
});
