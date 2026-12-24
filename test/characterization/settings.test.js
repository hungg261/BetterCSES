// The settings panel as shipped: js/main.js on the pages it changes.

import { describe, expect, it } from "vitest";
import { listPage, resultPage, submitPage, taskPage } from "../support/fixtures.js";
import { openPage } from "./harness.js";

const TASK_URL = "https://cses.fi/problemset/task/1083";
const openTask = (options) => openPage({ url: TASK_URL, html: taskPage(), ...options });
const openList = (options) => openPage({ url: "https://cses.fi/problemset/", html: listPage(), ...options });

const hidden = (page) => [...page.document.documentElement.classList].filter((name) => name.startsWith("ext-off-"));
const fetched = (page) => page.log.filter(([kind]) => kind === "fetch").map(([, url]) => url);
const altComma = (page) => page.keydown({ key: ",", code: "Comma", altKey: true });
const count = (page, selector) => page.document.querySelectorAll(selector).length;

describe("settings", () => {
    it.each([
        ["a task", TASK_URL, taskPage()],
        ["the submit page", "https://cses.fi/problemset/submit/1083/", submitPage()],
        ["the problem list", "https://cses.fi/problemset/", listPage()],
        ["a result", "https://cses.fi/problemset/result/1/", resultPage()],
        ["the front page", "https://cses.fi/", resultPage()],
    ])("has its button on %s", async (_name, url, html) => {
        const page = await openPage({ url, html });

        expect(count(page, ".ext-settings-button")).toBe(1);
        expect(count(page, ".ext-settings")).toBe(0);
    });

    it("opens with Alt+, and saves what is switched off in one place", async () => {
        const page = await openTask();
        await altComma(page);
        const before = page.log.length;

        await page.click('[data-setting="tags"]');
        await page.click('[data-setting="backToTop"]');

        expect(page.log.slice(before)).toEqual([
            ["storage.set", { settings: { tags: false } }],
            ["storage.set", { settings: { tags: false, backToTop: false } }],
        ]);
        expect(hidden(page)).toEqual(["ext-off-tags", "ext-off-backToTop"]);
        expect(page.styles().join(" ")).toContain(":root.ext-off-tags .ext-tags { display: none !important; }");
    });

    it("applies the stored choices when a page opens", async () => {
        const page = await openTask({
            storage: { settings: { quickSubmit: false, tips: false, problemNavigation: false, submitShortcut: false } },
        });

        expect(hidden(page)).toEqual(["ext-off-quickSubmit", "ext-off-tips", "ext-off-problemNavigation"]);
        expect(count(page, ".ext-quick-submit")).toBe(0);
        expect(fetched(page).filter((url) => url.startsWith("/problemset/submit/"))).toEqual([]);

        const event = await page.keydown({ key: "Enter", ctrlKey: true });
        expect(event.defaultPrevented).toBe(false);
    });

    it("adds Quick Submit as soon as it is switched back on", async () => {
        const page = await openTask({ storage: { settings: { quickSubmit: false } } });
        await altComma(page);

        await page.click('[data-setting="quickSubmit"]');

        expect(count(page, ".ext-quick-submit")).toBe(1);
        expect(fetched(page)).toContain("/problemset/submit/1083/");
    });

    it("translates every task when a language is chosen", async () => {
        const page = await openTask({ storage: { settings: { translateTo: "vi" } } });
        await page.advance(100);

        expect(page.$("#translate-container select").value).toBe("vi");
        expect(page.$(".content .md p").textContent).toContain("[vi]");
        expect(fetched(page).some((url) => url.startsWith("https://translate.googleapis.com/"))).toBe(true);
    });

    it("opens the list the way it was left", async () => {
        const page = await openList({ storage: { settings: { flatList: true, flatSort: "solvers" } } });

        expect(page.$(".ext-setting-toggle input").checked).toBe(true);
        expect(page.$(".ext-flat-container").style.display).toBe("block");
        expect(page.$(".ext-flat-sort").value).toBe("solvers");
        // The topic badge sits inside the link, after the name.
        expect(page.$(".ext-flat-container .task-list li a").firstChild.textContent).toBe("No Tags Yet");
    });

    it("remembers what is chosen in the list itself", async () => {
        const page = await openList();

        await page.click(".ext-setting-toggle input");
        await page.change(".ext-flat-sort", "acRate");

        expect(page.stored.settings).toEqual({ flatList: true, flatSort: "acRate" });
    });
});
