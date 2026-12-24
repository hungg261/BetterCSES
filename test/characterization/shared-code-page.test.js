import { describe, expect, it } from "vitest";
import { resultPage } from "../support/fixtures.js";
import { openPage } from "./harness.js";

const RESULT_URL = "https://cses.fi/problemset/result/999/";
const openResult = (options) => openPage({ url: RESULT_URL, html: resultPage(), ...options });
const CODE = "#include <iostream>\nint main() {}\n";

describe.each([
    ["result", RESULT_URL],
    ["paste", "https://cses.fi/paste/0123abc/"],
])("%s page", (_kind, url) => {
    it("adds a copy entry to the action bar and moves the bar above the code", async () => {
        const page = await openResult({ url });
        const item = page.$(".content .nav li:last-child");
        expect(page.dom(".content")).toMatchSnapshot();

        await page.click(item);
        expect(page.log.at(-1)).toEqual(["clipboard", CODE]);
        expect(item.querySelector("a").textContent).toBe("Copied! :)");
        await page.advance(999);
        expect(item.querySelector("a").textContent).toBe("Copied! :)");
        await page.advance(1);
        expect(item.querySelector("a").textContent).toBe("Copy to clipboard");
    });

    it("adds its own copy bar when there is no action bar", async () => {
        const page = await openResult({ url, html: resultPage({ actionBar: false }) });
        const link = page.$(".content > div > a");
        expect(page.dom(".content")).toMatchSnapshot();

        await page.click(link);
        expect(page.log.at(-1)).toEqual(["clipboard", CODE]);
        expect(link.textContent).toBe("Copied! :)");
        await page.advance(1000);
        expect(link.textContent).toBe("Copy to clipboard");
    });

    it("adds nothing when there is no code", async () => {
        const page = await openResult({ url, html: resultPage({ code: false }) });

        expect(page.dom(".content")).not.toContain("Copy to clipboard");
    });
});

describe("pages outside the problem set routes", () => {
    it("only adds the floating back-to-top button", async () => {
        const page = await openPage({ url: "https://cses.fi/", html: resultPage() });

        expect(page.dom()).toMatchSnapshot();
        expect(page.log).toEqual([]);
    });
});
