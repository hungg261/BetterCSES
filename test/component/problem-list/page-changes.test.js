// Headings, dashboard, table of contents and the flat list.

import { scrollToLinkedTopic } from "../../../src/features/problem-list/toc.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createDashboard } from "../../../src/features/problem-list/dashboard.js";
import { enhanceProblemList } from "../../../src/features/problem-list/index.js";
import { createTableOfContents } from "../../../src/features/problem-list/toc.js";
import { listPage } from "../../support/fixtures.js";
import { usePage } from "../../support/page.js";
import { memorySettings } from "../../support/settings.js";

const enhance = () =>
    enhanceProblemList({
        window,
        document,
        metadata: { getTags: vi.fn(), getTips: vi.fn() },
        confirm: vi.fn(),
        navigate: vi.fn(),
        random: Math.random,
        settings: memorySettings(),
    });
const $ = (selector) => document.querySelector(selector);
const names = (selector) => Array.from(document.querySelectorAll(`${selector} > li > a`), (a) => a.firstChild.textContent);
const change = (element, value) => {
    element.value = value;
    element.dispatchEvent(new Event("change"));
};

describe("enhanced problem list", () => {
    beforeEach(() => {
        usePage(listPage());
        enhance();
    });

    it("places the dashboard and the table of contents above the first heading", () => {
        const children = Array.from($(".content").children).slice(0, 3);

        expect(children.map((el) => el.className || el.tagName)).toEqual([
            "ext-container ext-dashboard",
            "ext-container ext-toc",
            "H2",
        ]);
    });

    it("gives each topic an anchor, a counter and a sort control", () => {
        expect($("#topic-1 + .ext-topic-stats").textContent).toBe("Solved: 1/4");
        expect($("#topic-2 > select.ext-topic-sort").options).toHaveLength(3);
    });

    it("sorts a topic repeatedly without losing items", () => {
        const list = "#topic-2 + .ext-topic-stats + .task-list";
        const original = $(list).innerHTML;
        for (const mode of ["solvers", "acRate", "solvers", "default"]) change($("#topic-2 select"), mode);

        expect($(list).innerHTML).toBe(original);
    });

    it("swaps the topics for the flat list and back", () => {
        const checkbox = $(".ext-setting-toggle input");
        checkbox.click();

        expect($(".ext-flat-container").style.display).toBe("block");
        expect($(".ext-toc").style.display).toBe("none");
        expect($("#topic-1").style.display).toBe("none");
        expect($(".ext-flat-container .ext-badge").textContent).toBe("Introductory Problems");

        checkbox.click();
        expect($(".ext-flat-container").style.display).toBe("none");
        expect($("#topic-1").style.display).toBe("");
    });

    it("keeps the General section hidden, also after flattening the list and back", () => {
        const general = () => {
            const heading = $(".content > h2");
            return [heading.textContent, heading.style.display, heading.nextElementSibling.style.display];
        };
        expect(general()).toEqual(["General", "none", "none"]);

        $(".ext-setting-toggle input").click();
        $(".ext-setting-toggle input").click();
        expect(general()).toEqual(["General", "none", "none"]);
    });

    it("keeps the flat list in step with its sort control", () => {
        $(".ext-setting-toggle input").click();
        change($(".ext-flat-sort"), "solvers");

        expect(names(".ext-flat-container .task-list")[0]).toBe("No Tags Yet");
        expect(names(".ext-flat-container .task-list")).toHaveLength(7);
    });
});

describe("enhanced problem list and the settings", () => {
    const enhanceWith = (values) => {
        usePage(listPage());
        const settings = memorySettings(values);
        enhanceProblemList({ window, document, metadata: {}, confirm: vi.fn(), navigate: vi.fn(), random: () => 0, settings });
        return settings;
    };
    const checkbox = () => $(".ext-setting-toggle input");
    const view = () => [
        checkbox().checked,
        $(".ext-flat-container").style.display,
        $("#topic-1").style.display,
        $(".ext-dashboard").open,
    ];
    const flat = () => names(".ext-flat-container .task-list");

    it("remembers the flat list and its order", () => {
        const settings = enhanceWith();

        checkbox().click();
        change($(".ext-flat-sort"), "acRate");

        expect(settings.get()).toMatchObject({ flatList: true, flatSort: "acRate" });
        checkbox().click();
        expect(settings.get()).toMatchObject({ flatList: false, flatSort: "acRate" });
    });

    it("opens flat and sorted when it was left that way", () => {
        enhanceWith({ flatList: true, flatSort: "solvers" });

        expect(view()).toEqual([true, "block", "none", true]);
        expect($(".ext-flat-sort").value).toBe("solvers");
        expect(flat()[0]).toBe("No Tags Yet");
    });

    it("leaves the page as built when the list is not flat", () => {
        enhanceWith();

        expect(view()).toEqual([false, "none", "", true]);
        expect($("#topic-1").hasAttribute("style")).toBe(false);
    });

    it("starts with the dashboard closed when that is chosen", () => {
        enhanceWith({ dashboardOpen: false });

        expect(view()).toEqual([false, "none", "", false]);
    });

    it("opens the dashboard for a flat list, which is inside it", () => {
        enhanceWith({ dashboardOpen: false, flatList: true });

        expect(view()).toEqual([true, "block", "none", true]);
    });

    it("follows changes made in the settings panel", () => {
        const settings = enhanceWith();

        settings.set({ dashboardOpen: false });
        expect(view()).toEqual([false, "none", "", false]);
        settings.set({ flatList: true });
        expect(view()).toEqual([true, "block", "none", true]);
        settings.set({ flatList: false });
        expect(view()).toEqual([false, "none", "", true]);
        settings.set({ dashboardOpen: true });
        settings.set({ dashboardOpen: false });
        expect(view()).toEqual([false, "none", "", false]);
    });

    it("keeps the dashboard open while the list is flat, whatever the default", () => {
        const settings = enhanceWith({ flatList: true });

        settings.set({ dashboardOpen: false });

        expect(view()).toEqual([true, "block", "none", true]);
    });

    it("does not close a dashboard under the visitor who un-flattens the list in it", () => {
        enhanceWith({ dashboardOpen: false });
        $(".ext-dashboard").open = true;

        checkbox().click();
        checkbox().click();

        expect(view()).toEqual([false, "none", "", true]);
    });

    it("opens a dashboard the visitor closed when the list is flattened from the panel", () => {
        const settings = enhanceWith();
        $(".ext-dashboard").open = false;

        settings.set({ flatList: true });

        expect($(".ext-dashboard").open).toBe(true);
    });

    it("leaves a dashboard the visitor closed alone when something else changes", () => {
        const settings = enhanceWith();
        $(".ext-dashboard").open = false;

        settings.set({ tags: false });

        expect($(".ext-dashboard").open).toBe(false);
    });

    it("sorts the flat list again when the settings are reset", () => {
        const settings = enhanceWith({ flatList: true });
        const original = flat();
        change($(".ext-flat-sort"), "solvers");
        expect(flat()).not.toEqual(original);

        settings.set({ flatSort: "default" });

        expect($(".ext-flat-sort").value).toBe("default");
        expect(flat()).toEqual(original);
    });
});

describe("enhanceProblemList on unusual pages", () => {
    it("changes nothing without headings", () => {
        usePage('<div class="content"><p>Maintenance</p></div>');
        enhance();

        expect(document.body.innerHTML).toBe('<div class="content"><p>Maintenance</p></div>');
    });

    it("hides General sections together with their lists, the first one included", () => {
        usePage(`<div class="content"><h2>General</h2><ul class="task-list"></ul><h2>General tips</h2>
<ul class="task-list"></ul><h2>General news</h2><p>text</p></div>`);
        enhance();

        const hidden = Array.from(document.querySelectorAll(".content > *"))
            .filter((el) => el.style.display === "none")
            .map((el) => el.textContent || el.className);
        expect(hidden).toEqual(["General", "task-list", "General tips", "task-list", "General news"]);
    });

    it("decorates topics but adds no dashboard without a content area", () => {
        usePage("<h2>General</h2><h2>Trees</h2><ul class='task-list'></ul>");
        enhance();

        expect($("#topic-1")).not.toBeNull();
        expect($(".ext-dashboard")).toBeNull();
    });
});

describe("scrollToLinkedTopic", () => {
    const open = (hash, navigation) => {
        usePage('<h2 id="topic-3">Trees</h2><h2 id="other">Other</h2>');
        const scrolled = [];
        document.querySelectorAll("h2").forEach((heading) => (heading.scrollIntoView = () => scrolled.push(heading.id)));
        const entries = navigation ? [{ type: navigation }] : [];
        const window = { location: { hash }, performance: { getEntriesByType: () => entries } };
        scrollToLinkedTopic({ window, document });
        return scrolled;
    };

    it.each(["navigate", undefined])("goes to the linked topic on a new visit (%s)", (navigation) => {
        expect(open("#topic-3", navigation)).toEqual(["topic-3"]);
    });

    it.each(["reload", "back_forward"])("leaves the position to the browser on %s", (navigation) => {
        expect(open("#topic-3", navigation)).toEqual([]);
    });

    it.each(["", "#other", "#topic-99", "#topic-3x"])("does nothing for %o", (hash) => {
        expect(open(hash, "navigate")).toEqual([]);
    });
});

describe("createDashboard", () => {
    const summary = { total: 12000, solved: 2, untouched: 3, attempted: [] };

    it("formats large numbers and leaves out an empty unsolved list", () => {
        const dashboard = createDashboard(document, { summary, sections: [] });

        expect(dashboard.open).toBe(true);
        expect(dashboard.querySelector(".ext-stats-line strong").textContent).toBe((12000).toLocaleString());
        expect(dashboard.querySelector(".ext-unsolved")).toBeNull();
    });

    it("shows the unsolved list before the other sections", () => {
        const attempted = [{ linkText: "A", url: "https://cses.fi/problemset/task/1" }];
        const section = document.createElement("section");
        const dashboard = createDashboard(document, { summary: { ...summary, attempted }, sections: [section] });

        const order = Array.from(dashboard.querySelector(".ext-dashboard-content").children, (el) => el.tagName);
        expect(order).toEqual(["P", "DETAILS", "SECTION"]);
    });
});

describe("createTableOfContents", () => {
    it("links the visible headings after the first one", () => {
        usePage('<h2>General</h2><h2 id="topic-1">A</h2><h2 style="display: none">Hidden</h2><h2>No anchor</h2>');
        const links = createTableOfContents(document).querySelectorAll("a");

        expect(Array.from(links, (a) => [a.textContent, a.getAttribute("href")])).toEqual([
            ["A", "#topic-1"],
            ["No anchor", "#"],
        ]);
    });
});
