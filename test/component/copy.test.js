// Sample blocks on task pages and the copy button on result/paste pages.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addCopySubmissionButton } from "../../src/features/copy-code.js";
import { formatSampleBlocks } from "../../src/features/sample-blocks.js";
import { resultPage, taskPage } from "../support/fixtures.js";
import { usePage } from "../support/page.js";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("sample blocks", () => {
    const setup = (html = taskPage()) => {
        usePage(html);
        const copyText = vi.fn(async () => {});
        formatSampleBlocks({ document, copyText });
        return { copyText, headers: () => Array.from(document.querySelectorAll(".ext-pre-header")) };
    };

    it("names each block after the heading in front of it, and hides that heading", () => {
        const { headers } = setup();

        expect(headers().map((h) => h.querySelector("span").textContent)).toEqual(["Input", "Output", "Data"]);
        const hidden = Array.from(document.querySelectorAll(".md p")).filter((p) => p.style.display === "none");
        expect(hidden.map((p) => p.textContent)).toEqual(["Input:", "Output:"]);
    });

    it("moves every block into its frame", () => {
        setup();

        expect(document.querySelectorAll(".ext-pre-wrapper > .ext-pre-header + pre")).toHaveLength(3);
    });

    it("copies the block and confirms for two seconds", () => {
        const { copyText, headers } = setup();
        const button = headers()[1].querySelector("button");
        button.click();

        expect(copyText).toHaveBeenCalledWith("4\n");
        expect(button.textContent).toBe("Copied!");
        vi.advanceTimersByTime(2000);
        expect(button.textContent).toBe("Copy");
    });

    it("changes nothing on a page without samples", () => {
        const { headers } = setup("<div class='content'><p>No samples</p></div>");

        expect(headers()).toHaveLength(0);
    });
});

describe("copy submitted code", () => {
    const setup = (html) => {
        usePage(html);
        const copyText = vi.fn(async () => {});
        addCopySubmissionButton({ document, copyText });
        return { copyText };
    };

    it.each([
        ["the action bar", resultPage(), ".content .nav li:last-child", ".content .nav li:last-child a"],
        ["its own bar", resultPage({ actionBar: false }), ".content > .skeleton a, .content div > a", "div > a"],
    ])("uses %s", (_label, html, trigger, label) => {
        const { copyText } = setup(html);
        document.querySelector(trigger).click();

        expect(copyText).toHaveBeenCalledWith("#include <iostream>\nint main() {}\n");
        expect(document.querySelector(label).textContent).toBe("Copied! :)");
        vi.advanceTimersByTime(1000);
        expect(document.querySelector(label).textContent).toBe("Copy to clipboard");
    });

    it("puts the action bar right above the code", () => {
        setup(resultPage());

        expect(document.querySelector("pre").previousElementSibling.matches(".nav")).toBe(true);
    });

    it("falls back to the first code block of the content", () => {
        const { copyText } = setup("<div class='content'><pre>plain</pre></div>");
        document.querySelector("a").click();

        expect(copyText).toHaveBeenCalledWith("plain");
    });

    it("adds nothing when there is no code", () => {
        setup(resultPage({ code: false }));

        expect(document.body.textContent).not.toContain("Copy to clipboard");
    });
});
