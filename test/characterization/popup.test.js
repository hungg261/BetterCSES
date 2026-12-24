import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { openPage } from "./harness.js";

const html = readFileSync(new URL("../../popup.html", import.meta.url), "utf8");
const openPopup = () => openPage({ url: "https://extension.test/popup.html", html, script: "js/popup.js" });

async function search(query) {
    const page = await openPopup();
    page.$("#problemInput").value = query;
    await page.click("#searchBtn");
    return page.log;
}

const pressKey = (page, key) =>
    page.$("#problemInput").dispatchEvent(new page.window.KeyboardEvent("keypress", { key, bubbles: true }));

describe("popup search", () => {
    it.each(["", "   "])("ignores the blank query %j", async (query) => {
        expect(await search(query)).toEqual([]);
    });

    it.each(["http://cses.fi/problemset/task/1068", "https://example.com/a b"])("opens the link %s as is", async (url) => {
        expect(await search(url)).toEqual([["open", url, "_blank"]]);
    });

    it("opens a problem by its ID", async () => {
        expect(await search("  1068 ")).toEqual([["open", "https://cses.fi/problemset/task/1068", "_blank"]]);
    });

    it("searches the problem set for anything else", async () => {
        expect(await search("two sets & more")).toEqual([
            [
                "open",
                "https://google.com/search?q=site%3Acses.fi%2Fproblemset%20two%20sets%20%26%20more&btnI=1",
                "_blank",
            ],
        ]);
    });

    it("searches when Enter is pressed, and on no other key", async () => {
        const page = await openPopup();
        page.$("#problemInput").value = "1068";
        pressKey(page, "a");
        expect(page.log).toEqual([]);

        pressKey(page, "Enter");
        expect(page.log).toEqual([["open", "https://cses.fi/problemset/task/1068", "_blank"]]);
    });
});
