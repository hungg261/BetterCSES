import { describe, expect, it } from "vitest";
import { parseProblemList } from "../../../src/features/problem-list/parse-list.js";
import { listPage } from "../../support/fixtures.js";
import { usePage } from "../../support/page.js";

describe("parseProblemList", () => {
    it("reads every topic with its problems", () => {
        usePage(listPage());
        const { headingCount, topics, generalHeadings } = parseProblemList(document);

        expect(headingCount).toBe(3);
        expect(generalHeadings.map((h) => h.textContent)).toEqual(["General"]);
        expect(topics.map((t) => [t.title, t.headingIndex, t.problems.length])).toEqual([
            ["Introductory Problems", 1, 4],
            ["Sorting and Searching", 2, 3],
        ]);
        expect(topics[0].problems[1]).toMatchObject({
            id: "1083",
            title: "Missing Number",
            url: "https://cses.fi/problemset/task/1083",
            topic: "Introductory Problems",
            status: "attempted",
            solved: false,
            solvers: 300,
            acRate: 0.5,
            tags: [],
        });
        expect(topics[0].problems[1].html).toMatch(/^<li class="task">.*<\/li>$/);
    });

    it("leaves the page untouched", () => {
        usePage(listPage());
        const before = document.body.innerHTML;
        parseProblemList(document);

        expect(document.body.innerHTML).toBe(before);
    });

    it("tolerates items without a link, counter or score", () => {
        usePage("<h2>General</h2><h2>Misc</h2><ul class='task-list'><li>Coming soon</li></ul>");
        const [problem] = parseProblemList(document).topics[0].problems;

        expect(problem).toMatchObject({ id: undefined, title: "", url: "", status: "untouched", solvers: 0, acRate: 0 });
    });

    it("reports General headings, the first one included, and skips headings without a list", () => {
        usePage(`<h2>General</h2><h2>News</h2><p></p><h2>General rules</h2><ul class="task-list"></ul>`);
        const { topics, generalHeadings } = parseProblemList(document);

        expect(topics).toEqual([]);
        expect(generalHeadings.map((h) => h.textContent)).toEqual(["General", "General rules"]);
    });

    it("takes the title from the heading's own text, not from its children", () => {
        usePage(`<h2>x</h2><h2> Geometry <small>new</small></h2><ul class="task-list"></ul>
<h2><em>Trees</em></h2><ul class="task-list"></ul>`);

        expect(parseProblemList(document).topics.map((t) => t.title)).toEqual(["Geometry", "Trees"]);
    });

    it("never treats the first heading as a topic", () => {
        usePage(`<h2>Welcome</h2><ul class="task-list"><li class="task"><a href="/problemset/task/1">A</a></ul>`);
        const { topics, generalHeadings } = parseProblemList(document);

        expect([topics, generalHeadings]).toEqual([[], []]);
    });

    it("finds nothing on an empty page", () => {
        usePage("");

        expect(parseProblemList(document)).toEqual({ headingCount: 0, topics: [], generalHeadings: [] });
    });
});
