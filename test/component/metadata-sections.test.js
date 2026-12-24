import { beforeEach, describe, expect, it, vi } from "vitest";
import { addTagsSection, addTipsSection } from "../../src/features/metadata-sections.js";
import { taskPage } from "../support/fixtures.js";
import { usePage } from "../support/page.js";

const metadata = (tags = ["dp", "<b>math</b>"], tips = ["Think twice."]) => ({
    getTags: vi.fn(async () => tags),
    getTips: vi.fn(async () => tips),
});
const deps = (overrides) => ({ document, pathname: "/problemset/task/1083", metadata: metadata(), ...overrides });
const items = () => Array.from(document.querySelectorAll(".nav.sidebar li"), (li) => li.textContent);

beforeEach(() => usePage(taskPage()));

describe.each([
    ["Tags", addTagsSection, "getTags", ["dp", "<b>math</b>"]],
    ["Tips", addTipsSection, "getTips", ["Think twice."]],
])("%s section", (title, add, lookup, expected) => {
    it("lists the entries of the open problem as text, collapsed", async () => {
        const injected = deps();
        await add(injected);

        expect(injected.metadata[lookup]).toHaveBeenCalledWith("1083");
        expect(document.querySelector(".nav.sidebar > div h4").textContent).toBe(title);
        expect(document.querySelector("details").open).toBe(false);
        expect(document.querySelector("summary").textContent).toBe(`Show ${title}`);
        expect(items()).toEqual(expected);
        expect(document.querySelector(".nav.sidebar li b")).toBeNull();
    });

    it("says when there are none", async () => {
        await add(deps({ metadata: metadata([], []) }));

        expect(document.querySelector("details p").textContent).toBe(`No ${title}`);
    });

    it.each([
        ["there is no sidebar", { pathname: "/problemset/task/1083" }, taskPage({ withSidebar: false })],
        ["the page is not about a problem", { pathname: "/problemset/" }, taskPage()],
    ])("requests nothing when %s", async (_label, overrides, html) => {
        usePage(html);
        const injected = deps(overrides);
        await add(injected);

        expect(injected.metadata[lookup]).not.toHaveBeenCalled();
        expect(document.querySelector("details")).toBeNull();
    });

    it("adds nothing when the lookup fails", async () => {
        const failing = { [lookup]: async () => Promise.reject(new TypeError("broken")) };

        await expect(add(deps({ metadata: failing }))).rejects.toThrow("broken");
        expect(document.querySelector("details")).toBeNull();
    });
});
