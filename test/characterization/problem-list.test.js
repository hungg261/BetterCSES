import { describe, expect, it } from "vitest";
import { TOPICS, listPage } from "../support/fixtures.js";
import { openPage } from "./harness.js";

const LIST_URL = "https://cses.fi/problemset/";
const openList = (options) => openPage({ url: LIST_URL, html: listPage(), ...options });

const names = (page, listSelector) => page.$$(`${listSelector} > li > a`).map((a) => a.firstChild.textContent);
const topicList = (n) => `#topic-${n} + .ext-topic-stats + .task-list`;
const resultCount = (page) => page.$(".ext-tag-result-count").textContent;
const tagOptions = (page) => page.$$(".ext-tag-option").map((label) => label.textContent);
const tagCheckbox = (tag) => `.ext-tag-option input[value="${tag}"]`;
const excludeSolved = ".ext-tag-exclude input";
const clearButton = ".ext-tag-controls button:nth-of-type(1)";
const randomButton = ".ext-tag-controls button:nth-of-type(2)";
const fetches = (page) => page.log.filter(([kind]) => kind === "fetch").map(([, url]) => url);

async function openTagBrowser(options) {
    const page = await openList(options);
    await page.open(".ext-tag-browser");
    return page;
}

const onlyRemote = (suffix, response) => (url) =>
    url.startsWith("https://raw.githubusercontent.com/") && url.endsWith(suffix) ? response() : undefined;

describe("problem list page", () => {
    it("renders the dashboard, table of contents and topic statistics", async () => {
        const page = await openList();

        expect(page.$(".ext-stats-line").textContent).toBe("Total: 7 | Solved: 2 | Untouched: 3 | Unsolved: 2");
        expect(page.$$(".ext-topic-stats").map((el) => el.textContent)).toEqual(["Solved: 1/4", "Solved: 1/3"]);
        expect(page.$$(".ext-toc-list a").map((a) => a.getAttribute("href"))).toEqual(["#topic-1", "#topic-2"]);
        expect(fetches(page)).toEqual([]);
        expect(page.dom()).toMatchSnapshot("body");
        expect(page.styles()).toMatchSnapshot("styles");
        expect(page.log).toMatchSnapshot("log");
    });

    it("marks a fully solved topic and hides the unsolved section when nothing was attempted", async () => {
        const topics = [{ name: "Done", tasks: TOPICS[0].tasks.map((t) => [...t.slice(0, 3), "full"]) }];
        const page = await openList({ html: listPage({ topics }) });

        expect(page.$(".ext-topic-stats").textContent).toBe("Solved: 4/4 ✅");
        expect(page.$$(".ext-unsolved")).toHaveLength(0);
    });

    it("lists attempted problems", async () => {
        const page = await openList();

        expect(page.$(".ext-unsolved > summary").textContent).toBe("Show unsolved problems (2)");
        expect(page.$$(".ext-unsolved-list a").map((a) => [a.textContent, a.href])).toEqual([
            ["Missing Number", "https://cses.fi/problemset/task/1083"],
            ["Increasing Array", "https://cses.fi/problemset/task/1094"],
        ]);
    });

    it("sorts one topic by solvers, AC rate and back to the default order", async () => {
        const page = await openList();
        const select = "#topic-1 select";

        await page.change(select, "solvers");
        expect(names(page, topicList(1))).toEqual(["Missing Number", "Repetitions", "Weird Algorithm", "Increasing Array"]);
        expect(page.dom(topicList(1))).toMatchSnapshot("by solvers");

        await page.change(select, "acRate");
        expect(names(page, topicList(1))).toEqual(["Repetitions", "Missing Number", "Increasing Array", "Weird Algorithm"]);

        await page.change(select, "default");
        expect(names(page, topicList(1))).toEqual(["Weird Algorithm", "Missing Number", "Repetitions", "Increasing Array"]);
        expect(names(page, topicList(2))).toEqual(["Distinct Numbers", "Apartments", "No Tags Yet"]);
    });

    it("flattens the list, sorts it and restores the topic view", async () => {
        const page = await openList();
        const flat = ".ext-flat-container .task-list";

        await page.click(".ext-setting-toggle input");
        expect(names(page, flat)).toEqual([
            "Weird Algorithm",
            "Missing Number",
            "Repetitions",
            "Increasing Array",
            "Distinct Numbers",
            "Apartments",
            "No Tags Yet",
        ]);
        expect(page.dom(".content")).toMatchSnapshot("flattened");

        await page.change(".ext-flat-sort", "solvers");
        expect(names(page, flat)).toEqual([
            "No Tags Yet",
            "Distinct Numbers",
            "Apartments",
            "Missing Number",
            "Repetitions",
            "Weird Algorithm",
            "Increasing Array",
        ]);

        await page.change(".ext-flat-sort", "acRate");
        expect(names(page, flat)).toEqual([
            "Distinct Numbers",
            "No Tags Yet",
            "Repetitions",
            "Missing Number",
            "Increasing Array",
            "Apartments",
            "Weird Algorithm",
        ]);
        expect(page.dom(flat)).toMatchSnapshot("flat by AC rate");

        await page.click(".ext-setting-toggle input");
        expect(page.dom(".content")).toMatchSnapshot("restored");
    });
});

describe("tag browser", () => {
    it("loads tags once, only when it is first opened", async () => {
        const page = await openList();
        expect(resultCount(page)).toBe("Open this section to load tags.");

        await page.open(".ext-tag-browser");
        page.$(".ext-tag-browser").open = false;
        await page.settle();
        await page.open(".ext-tag-browser");

        expect(fetches(page)).toEqual([
            "https://raw.githubusercontent.com/hungg261/BetterCSES/refs/heads/master/database/tags.json",
        ]);
        expect(resultCount(page)).toBe("7 problems");
        expect(page.dom(".ext-tag-browser")).toMatchSnapshot();
    });

    it("keeps only problems that carry every selected tag, and clears the selection", async () => {
        const page = await openTagBrowser();

        await page.click(tagCheckbox("math"));
        expect(resultCount(page)).toBe("1 problem");
        await page.click(tagCheckbox("implementation"));
        expect(names(page, ".ext-tag-results")).toEqual(["Missing Number"]);
        expect(page.dom(".ext-tag-browser")).toMatchSnapshot("two tags selected");

        await page.click(clearButton);
        expect(resultCount(page)).toBe("7 problems");
        expect(page.$(clearButton).hidden).toBe(true);
        expect(page.$$(".ext-tag-option input:checked")).toHaveLength(0);
    });

    it("excludes solved problems and drops selected tags that no longer exist", async () => {
        const page = await openTagBrowser();
        expect(tagOptions(page)).toEqual([
            "greedy",
            "implementation",
            "math",
            "sortings",
            "strings",
            "two pointers",
        ]);

        await page.click(tagCheckbox("sortings"));
        await page.click(excludeSolved);
        expect(resultCount(page)).toBe("1 problem");
        expect(names(page, ".ext-tag-results")).toEqual(["Apartments"]);
        expect(page.dom(".ext-tag-browser")).toMatchSnapshot("solved excluded");

        await page.click(excludeSolved);
        await page.click(tagCheckbox("sortings"));
        await page.click(tagCheckbox("strings"));
        await page.click(tagCheckbox("strings"));
        expect(resultCount(page)).toBe("7 problems");
    });

    it("applies an exclusion chosen before the tags were loaded", async () => {
        const page = await openList();
        await page.click(excludeSolved);
        expect(resultCount(page)).toBe("Open this section to load tags.");

        await page.open(".ext-tag-browser");
        expect(resultCount(page)).toBe("5 problems");
    });

    it("opens a random matching problem after confirmation", async () => {
        const page = await openTagBrowser({ random: () => 0.999 });
        await page.click(tagCheckbox("implementation"));
        await page.click(randomButton);

        expect(page.log.slice(-2)).toEqual([
            ["confirm", "Randomly selected: [1069] Repetitions\n\nOpen this problem?"],
            ["navigate", "https://cses.fi/problemset/task/1069"],
        ]);
    });

    it("stays on the page when the random problem is declined", async () => {
        const page = await openTagBrowser({ confirmAnswer: false });
        await page.click(randomButton);

        expect(page.log.at(-1)).toEqual(["confirm", "Randomly selected: [1068] Weird Algorithm\n\nOpen this problem?"]);
    });

    it("reports that nothing matches when a random problem is requested for an empty result", async () => {
        const page = await openTagBrowser();
        await page.click(tagCheckbox("math"));
        await page.click(tagCheckbox("strings"));
        expect(resultCount(page)).toBe("0 problems");

        await page.click(randomButton);
        expect(resultCount(page)).toBe("No problems match the selected tags.");
        expect(page.log.filter(([kind]) => kind === "confirm")).toEqual([]);
    });

    it("shows an empty result when every problem is solved and excluded", async () => {
        const topics = [{ name: "Done", tasks: TOPICS[0].tasks.map((t) => [...t.slice(0, 3), "full"]) }];
        const page = await openList({ html: listPage({ topics }) });
        await page.click(excludeSolved);
        await page.open(".ext-tag-browser");

        expect(resultCount(page)).toBe("0 problems");
        expect(page.$(randomButton).disabled).toBe(true);
        expect(page.dom(".ext-tag-browser")).toMatchSnapshot();
    });

    it("shows every problem when no tags exist", async () => {
        const page = await openTagBrowser({ network: onlyRemote("tags.json", () => ({ ok: true, json: async () => ({}) })) });

        expect(resultCount(page)).toBe("7 problems");
        expect(tagOptions(page)).toEqual([]);
    });

    it("shows an error message when the tag database is unusable", async () => {
        const page = await openTagBrowser({ network: onlyRemote("tags.json", () => ({ ok: true, json: async () => null })) });

        expect(resultCount(page)).toBe("Could not load problem tags. Please try reloading the page.");
        expect(page.log.at(-1)[0]).toBe("console.error");
        expect(page.log.at(-1)[1]).toContain("Unable to load problem tags:");
    });

    it.each([
        ["the request fails", () => Promise.reject(new TypeError("offline"))],
        ["the server answers with an error status", () => ({ ok: false, json: async () => ({}) })],
        [
            "the body is not JSON",
            () => ({
                ok: true,
                json: async () => {
                    throw new SyntaxError("bad json");
                },
            }),
        ],
    ])("falls back to the bundled tags when %s", async (_label, response) => {
        const page = await openTagBrowser({ network: onlyRemote("tags.json", response) });

        expect(tagOptions(page)).toEqual(["local tag", "math"]);
        expect(fetches(page)).toEqual([
            "https://raw.githubusercontent.com/hungg261/BetterCSES/refs/heads/master/database/tags.json",
            "chrome-extension://test-id/database/tags.json",
        ]);
    });

    it("falls back to the bundled tags when GitHub does not answer within two seconds", async () => {
        const hang = (url, init) =>
            url.startsWith("https://raw.githubusercontent.com/")
                ? new Promise((_resolve, reject) => init.signal.addEventListener("abort", () => reject(new Error("aborted"))))
                : undefined;
        const page = await openTagBrowser({ network: hang });

        await page.advance(1999);
        expect(resultCount(page)).toBe("Loading tags...");
        await page.advance(1);
        expect(tagOptions(page)).toEqual(["local tag", "math"]);
    });

    it("lists problems without tags when both sources fail", async () => {
        const page = await openTagBrowser({ network: () => Promise.reject(new TypeError("offline")) });

        expect(resultCount(page)).toBe("7 problems");
        expect(tagOptions(page)).toEqual([]);
    });
});

describe("problem list routing and unusual markup", () => {
    it.each([
        "https://cses.fi/problemset",
        "https://cses.fi/problemset/",
        "https://cses.fi/problemset/list",
        "https://cses.fi/problemset/list/",
    ])("enhances %s", async (url) => {
        const page = await openList({ url });

        expect(page.$$(".ext-dashboard")).toHaveLength(1);
    });

    // Existing behaviour, kept on purpose: following a table-of-contents link and reloading
    // leaves "#topic-1" in the URL, which no longer matches the list route.
    it("does not enhance the list when the URL carries a topic anchor", async () => {
        const page = await openList({ url: "https://cses.fi/problemset/#topic-1" });

        expect(page.$$(".ext-dashboard")).toHaveLength(0);
    });

    it("adds nothing to a page without headings", async () => {
        const page = await openList({ html: "<!DOCTYPE html><body><div class='content'><p>Maintenance</p></div></body>" });

        expect(page.$$(".ext-dashboard, .ext-toc")).toHaveLength(0);
    });

    it("skips headings without a task list and hides later General sections", async () => {
        const html = `<!DOCTYPE html><body><div class="content">
<h2>General</h2><ul class="task-list"><li class="text"><a href="/problemset/text/1">Intro</a></ul>
<h2>Announcements</h2><p>none</p>
<h2>More General Info</h2><ul class="task-list"><li class="text"><a href="/problemset/text/2">Extra</a></ul>
<h2>Geometry <small>new</small></h2><ul class="task-list"><li class="task"><a href="/problemset/task/2189">Point Location</a></ul>
</div></body>`;
        const page = await openList({ html });

        expect(page.dom()).toMatchSnapshot();
    });
});
