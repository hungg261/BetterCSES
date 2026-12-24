import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTagBrowser } from "../../../src/features/problem-list/tag-browser.js";
import { usePage } from "../../support/page.js";

const problem = (id, title, solved = false) => ({
    id,
    title,
    url: `https://cses.fi/problemset/task/${id}`,
    solved,
    html: `<li class="task"><a href="/problemset/task/${id}">${title}</a></li>`,
    tags: [],
});
const TAGS = { 1: ["dp", "math"], 2: ["dp"], 3: ["graphs"] };
const problems = [problem("1", "One", true), problem("2", "Two"), problem("3", "Three")];

function setup({ list = problems, getTags = async (id) => TAGS[id] ?? [], answer = true, random = () => 0 } = {}) {
    const deps = {
        document,
        metadata: { getTags: vi.fn(getTags) },
        confirm: vi.fn(() => answer),
        navigate: vi.fn(),
        random,
    };
    const section = createTagBrowser(deps, list);
    document.body.appendChild(section);

    const status = () => section.querySelector(".ext-tag-result-count").textContent;
    const [clear, randomButton] = section.querySelectorAll("button");
    return {
        ...deps,
        section,
        status,
        clear,
        randomButton,
        exclude: section.querySelector(".ext-tag-exclude input"),
        tag: (name) => section.querySelector(`.ext-tag-option input[value="${name}"]`),
        results: () => Array.from(section.querySelectorAll(".ext-tag-results a"), (a) => a.firstChild.textContent),
        async open(expected = /^\d+ problems?$/) {
            section.open = true;
            await vi.waitFor(() => expect(status()).toMatch(expected));
        },
    };
}

beforeEach(() => usePage(""));
afterEach(() => vi.restoreAllMocks());

describe("tag browser", () => {
    it("waits to be opened before looking anything up", () => {
        const browser = setup();

        expect(browser.metadata.getTags).not.toHaveBeenCalled();
        expect(browser.status()).toBe("Open this section to load tags.");
        expect(browser.randomButton.disabled).toBe(true);
    });

    it("shows every problem with its tags as badges", async () => {
        const browser = setup();
        await browser.open();

        expect(browser.status()).toBe("3 problems");
        expect(browser.results()).toEqual(["One", "Two", "Three"]);
        expect(browser.section.querySelector(".ext-tag-results li .ext-badge").textContent).toBe("dp");
        expect(browser.randomButton.disabled).toBe(false);
    });

    it("does not modify the problems it is given", async () => {
        const list = [problem("1", "One")];
        const browser = setup({ list });
        await browser.open();

        expect(list[0].tags).toEqual([]);
    });

    it("looks up only problems that have an ID", async () => {
        const browser = setup({ list: [problem("2", "Two"), { ...problem("x", "No id"), id: undefined }] });
        await browser.open();

        expect(browser.metadata.getTags.mock.calls).toEqual([["2"]]);
        expect(browser.status()).toBe("2 problems");
    });

    it("narrows and clears the selection", async () => {
        const browser = setup();
        await browser.open();

        browser.tag("dp").click();
        expect(browser.results()).toEqual(["One", "Two"]);
        expect(browser.clear.hidden).toBe(false);
        browser.clear.click();
        expect(browser.results()).toHaveLength(3);
        expect(browser.clear.hidden).toBe(true);
        expect(browser.tag("dp").checked).toBe(false);
    });

    it("forgets a selected tag that only solved problems had", async () => {
        const browser = setup();
        await browser.open();
        browser.tag("math").click();
        browser.exclude.click();

        expect(browser.tag("math")).toBeNull();
        expect(browser.results()).toEqual(["Two", "Three"]);
        expect(browser.clear.hidden).toBe(true);
    });

    it("opens the random problem only when confirmed", async () => {
        const declined = setup({ answer: false, random: () => 0.9 });
        await declined.open();
        declined.randomButton.click();

        expect(declined.confirm).toHaveBeenCalledWith("Randomly selected: [3] Three\n\nOpen this problem?");
        expect(declined.navigate).not.toHaveBeenCalled();
    });

    it("never offers a problem without a link", async () => {
        const browser = setup({ list: [{ ...problem("2", "Two"), url: "" }] });
        await browser.open();
        browser.randomButton.click();

        expect(browser.status()).toBe("No problems match the selected tags.");
        expect(browser.confirm).not.toHaveBeenCalled();
    });

    it("reports a failed load and tries again on the next opening", async () => {
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        let broken = true;
        const browser = setup({
            getTags: async (id) => (broken ? Promise.reject(new Error("broken")) : TAGS[id]),
        });
        await browser.open(/Could not load/);
        expect(log).toHaveBeenCalledWith("Unable to load problem tags:", expect.any(Error));
        expect(browser.results()).toEqual([]);

        broken = false;
        browser.section.open = false;
        await browser.open();
        expect(browser.status()).toBe("3 problems");
    });

    it("handles an empty problem list", async () => {
        const browser = setup({ list: [] });
        await browser.open();

        expect(browser.status()).toBe("0 problems");
        expect(browser.randomButton.disabled).toBe(true);
    });
});
