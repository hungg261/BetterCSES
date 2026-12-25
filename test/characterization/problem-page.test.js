import { describe, expect, it } from "vitest";
import { taskPage } from "../support/fixtures.js";
import { openPage } from "./harness.js";

const TASK_URL = "https://cses.fi/problemset/task/1083";
const openTask = (options) => openPage({ url: TASK_URL, html: taskPage(), ...options });

const fetches = (page) => page.log.filter(([kind]) => kind === "fetch").map(([, url]) => url);
const sidebarHeadings = (page) => page.$$(".nav.sidebar > div h4").map((h) => h.textContent);
const translateSelect = "#translate-container select";

describe("task page", () => {
    it("adds sample boxes, translation, tags, tips and navigation", async () => {
        const page = await openTask();

        expect(sidebarHeadings(page)).toEqual(["Translate (Beta)", "Tags", "Tips"]);
        expect(page.$$(".ext-pre-header span").map((s) => s.textContent)).toEqual(["Input", "Output", "Data"]);
        expect(page.dom()).toMatchSnapshot("body");
        expect(page.log).toMatchSnapshot("log");
    });

    it("says so when a problem has no tags or tips", async () => {
        const page = await openPage({ url: "https://cses.fi/problemset/task/1094", html: taskPage({ id: 1094 }) });

        expect(page.$$(".nav.sidebar details > p").map((p) => p.textContent)).toEqual(["No Tags", "No Tips"]);
    });

    it.each(["view", "stats"])("adds the sidebar sections but no sample boxes on %s pages", async (kind) => {
        const page = await openTask({ url: `https://cses.fi/problemset/${kind}/1083/` });

        expect(sidebarHeadings(page)).toEqual(["Translate (Beta)", "Tags", "Tips"]);
        expect(page.$$(".ext-pre-wrapper")).toHaveLength(0);
    });

    it("adds no sidebar sections and requests no tags or tips without a sidebar", async () => {
        const page = await openTask({ html: taskPage({ withSidebar: false }) });

        expect(page.$$("#translate-container, details")).toHaveLength(0);
        expect(fetches(page)).toEqual(["/problemset/submit/1083/"]);
    });

    it("waits for the tags fallback before adding tips", async () => {
        const hang = (url, init) =>
            url.endsWith("master/database/tags.json")
                ? new Promise((_resolve, reject) => init.signal.addEventListener("abort", () => reject(new Error("aborted"))))
                : undefined;
        const page = await openTask({ network: hang });
        expect(sidebarHeadings(page)).toEqual(["Translate (Beta)"]);

        await page.advance(2000);
        expect(sidebarHeadings(page)).toEqual(["Translate (Beta)", "Tags", "Tips"]);
        expect(page.$$(".nav.sidebar li").map((li) => li.textContent)).toEqual([
            "local tag",
            "math",
            "Use the sum formula.",
            "Use <long long>.",
        ]);
    });

    it("copies a sample and restores the button label after two seconds", async () => {
        const page = await openTask();
        const button = page.$$(".ext-pre-header button")[0];

        await page.click(button);
        expect(page.log.at(-1)).toEqual(["clipboard", "5\n2 3 1 5\n"]);
        expect(button.textContent).toBe("Copied!");

        await page.advance(1999);
        expect(button.textContent).toBe("Copied!");
        await page.advance(1);
        expect(button.textContent).toBe("Copy");
    });
});

describe("translation", () => {
    it("translates the statement while keeping formulas and code", async () => {
        const page = await openTask();
        await page.change(translateSelect, "vi");

        expect(page.$(translateSelect).disabled).toBe(false);
        expect(page.dom(".content")).toMatchSnapshot("translated");
        expect(page.log).toMatchSnapshot("log");
    });

    it("disables the selector while requests are in flight", async () => {
        const pending = (url) => (url.startsWith("https://translate.") ? new Promise(() => {}) : undefined);
        const page = await openTask({ network: pending });
        await page.change(translateSelect, "fr");

        expect(page.$(translateSelect).disabled).toBe(true);
    });

    it("keeps the original text when the service fails", async () => {
        const offline = (url) => (url.startsWith("https://translate.") ? Promise.reject(new TypeError("offline")) : undefined);
        const page = await openTask({ network: offline });
        await page.change(translateSelect, "ru");

        expect(page.dom(".content .md")).toMatchSnapshot();
    });

    it("puts protected parts wherever the translation moved their placeholders", async () => {
        const html = taskPage({
            content: `<div class="md"><p><span class="math">a</span> and <code>b</code></p></div>`,
        });
        const scrambled = (url) =>
            url.startsWith("https://translate.")
                ? { ok: true, json: async () => [[["mth 1 xxx then "], ["MTH0XXX and MTH 7 XXX end"]]] }
                : undefined;
        const page = await openTask({ html, network: scrambled });
        await page.change(translateSelect, "vi");

        expect(page.dom(".content .md p")).toMatchSnapshot();
    });

    it("translates from the original text when the language changes again", async () => {
        const page = await openTask();
        await page.change(translateSelect, "vi");
        const firstRound = fetches(page).filter((url) => url.startsWith("https://translate."));
        await page.change(translateSelect, "fr");
        const secondRound = fetches(page)
            .filter((url) => url.startsWith("https://translate."))
            .slice(firstRound.length);

        expect(secondRound).toEqual(firstRound.map((url) => url.replace("tl=vi", "tl=fr")));
    });

    it("reloads the page to return to English", async () => {
        const page = await openTask();
        await page.change(translateSelect, "vi");
        await page.change(translateSelect, "en");

        expect(page.log.at(-1)).toEqual(["reload"]);
    });
});

describe("problem navigation", () => {
    const openAt = (id) =>
        openPage({ url: `https://cses.fi/problemset/task/${id}`, html: taskPage({ id }) });
    const titles = (page) => page.$$('button[title$="Problem"]').map((b) => b.title);

    it.each([
        [1068, ["Next Problem"]],
        [1083, ["Previous Problem", "Next Problem"]],
        [1069, ["Previous Problem"]],
    ])("offers the neighbouring problems of %i", async (id, expected) => {
        const page = await openAt(id);

        expect(titles(page)).toEqual(expected);
    });

    it("adds nothing when the current problem is not in the sidebar", async () => {
        const page = await openPage({ url: "https://cses.fi/problemset/task/4000", html: taskPage({ id: 4000 }) });

        expect(titles(page)).toEqual([]);
    });

    it("navigates to the previous and next problem", async () => {
        const page = await openAt(1083);
        await page.click('button[title="Previous Problem"]');
        await page.click('button[title="Next Problem"]');

        expect(page.log.slice(-2)).toEqual([
            ["navigate", "https://cses.fi/problemset/task/1068"],
            ["navigate", "https://cses.fi/problemset/task/1069"],
        ]);
    });

    it("appears only while the pointer is near", async () => {
        const page = await openAt(1083);
        const container = page.$('button[title="Next Problem"]').parentElement;
        await page.mouseMove(900, 600);
        expect(container.style.opacity).toBe("0");

        container.getBoundingClientRect = () => ({ left: 900, top: 600, width: 85, height: 40 });
        await page.mouseMove(942, 819);
        expect([container.style.opacity, container.style.pointerEvents]).toEqual(["1", "auto"]);
        await page.mouseMove(942, 820);
        expect([container.style.opacity, container.style.pointerEvents]).toEqual(["0", "none"]);
    });
});

describe("back to top button", () => {
    it("appears after scrolling down, hides again and scrolls to the top", async () => {
        const page = await openTask();
        const button = page.$('button[title="Back to Top"]');

        await page.scrollPage(300);
        expect(button.style.display).toBe("none");

        await page.scrollPage(301);
        await page.advance(10);
        expect([button.style.display, button.style.opacity]).toEqual(["block", "1"]);

        await page.scrollPage(0);
        expect(button.style.opacity).toBe("0");
        await page.advance(300);
        expect(button.style.display).toBe("none");

        await page.click(button);
        expect(page.log.at(-1)).toEqual(["scrollTo", { top: 0, behavior: "smooth" }]);
    });

    it("stays visible when the page is scrolled down again before it has faded out", async () => {
        const page = await openTask();
        const button = page.$('button[title="Back to Top"]');
        await page.scrollPage(500);
        await page.scrollPage(0);
        await page.scrollPage(500);
        await page.advance(300);

        expect(button.style.display).toBe("block");
    });
});

describe("submit hotkey on a task page", () => {
    it.each([{ ctrlKey: true }, { metaKey: true }])("opens the submit page with %o + Enter", async (modifier) => {
        const page = await openTask();
        const event = await page.keydown({ key: "Enter", ...modifier });

        expect(event.defaultPrevented).toBe(true);
        expect(page.log.at(-1)).toEqual(["navigate", "https://cses.fi/problemset/submit/1083/"]);
    });

    it("ignores Enter without a modifier", async () => {
        const page = await openTask();
        const event = await page.keydown({ key: "Enter" });

        expect(event.defaultPrevented).toBe(false);
        expect(page.log.filter(([kind]) => kind === "navigate")).toEqual([]);
    });
});
