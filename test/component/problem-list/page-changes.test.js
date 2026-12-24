// Headings, dashboard, table of contents and the flat list.

import { scrollToLinkedTopic } from "../../../src/features/problem-list/toc.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createDashboard } from "../../../src/features/problem-list/dashboard.js";
import { enhanceProblemList } from "../../../src/features/problem-list/index.js";
import { createTableOfContents } from "../../../src/features/problem-list/toc.js";
import { listPage } from "../../support/fixtures.js";
import { usePage } from "../../support/page.js";

const enhance = () =>
    enhanceProblemList({
        window,
        document,
        metadata: { getTags: vi.fn(), getTips: vi.fn() },
        confirm: vi.fn(),
        navigate: vi.fn(),
        random: Math.random,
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
