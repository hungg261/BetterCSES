import { describe, expect, it } from "vitest";
import { submitForm, submitPage } from "../support/fixtures.js";
import { openPage } from "./harness.js";

const SUBMIT_URL = "https://cses.fi/problemset/submit/1083/";

/** Records whether the browser would have submitted the form natively. */
async function openSubmit(options) {
    const page = await openPage({ url: SUBMIT_URL, html: submitPage(), ...options });
    page.document.querySelector("form")?.addEventListener("submit", (event) => {
        event.preventDefault();
        page.log.push(["native form submit"]);
    });
    return page;
}

const submitButton = "input[type='submit']";
const posts = (page) => page.log.filter((entry) => entry[2] === "POST");
const kinds = (page) => page.log.map(([kind]) => kind);

const attachFile = (page, name, text) => {
    const file = new page.window.File([text], name, { type: "text/x-python" });
    Object.defineProperty(page.$("input[type='file']"), "files", { value: [file] });
};

describe("submit page", () => {
    it("adds a focused code box inside the form", async () => {
        const page = await openSubmit();

        expect(page.document.activeElement.id).toBe("code");
        expect(page.dom("form")).toMatchSnapshot();
    });

    it("puts the code box first in a short form", async () => {
        const content = `<form><select id="lang"></select><input type="submit"></form>`;
        const page = await openSubmit({ html: submitPage({ content }) });

        expect(page.$("form").firstElementChild.id).toBe("code");
    });

    it("does nothing without a form", async () => {
        const page = await openSubmit({ html: submitPage({ content: "<p>Please log in</p>" }) });

        expect(page.document.getElementById("code")).toBeNull();
        expect(page.log).toEqual([]);
    });

    it("restores the stored language and option in two delayed steps", async () => {
        const page = await openSubmit({ storage: { language: "Python3", option: "C++20" } });
        expect([page.$("#lang").value, page.$("#option").value]).toEqual(["C++", "C++17"]);

        await page.advance(299);
        expect(page.$("#lang").value).toBe("C++");
        await page.advance(1);
        expect(page.$("#lang").value).toBe("Python3");
        expect(page.$("#option").value).toBe("C++17");
        await page.advance(300);
        expect(page.$("#option").value).toBe("C++20");

        // The second step re-announces the language, not the option.
        expect(page.log).toEqual([
            ["storage.set", { language: "Python3" }],
            ["storage.set", { language: "Python3" }],
        ]);
    });

    it("stores the current language even when nothing was stored before", async () => {
        const page = await openSubmit();
        await page.advance(600);

        expect(page.log).toEqual([
            ["storage.set", { language: "C++" }],
            ["storage.set", { language: "C++" }],
        ]);
    });

    it("remembers what the user selects", async () => {
        const page = await openSubmit();
        await page.change("#lang", "Python3");
        await page.change("#option", "C++20");

        expect(page.log).toEqual([
            ["storage.set", { language: "Python3" }],
            ["storage.set", { option: "C++20" }],
        ]);
    });

    it("uploads pasted code and follows the response", async () => {
        const page = await openSubmit();
        page.$("#code").value = "int main() {}";
        await page.click(submitButton);

        expect(kinds(page)).toEqual(["fetch", "navigate"]);
        expect(page.log).toMatchSnapshot();
    });

    it("omits the option when it is disabled", async () => {
        const page = await openSubmit();
        page.$("#option").disabled = true;
        page.$("#code").value = "print()";
        await page.click(submitButton);

        expect(posts(page)[0][3].map(([name]) => name)).toEqual([
            "csrf_token",
            "task",
            "lang",
            "target",
            "type",
            "file",
        ]);
    });

    it("stays on the page when the upload is rejected", async () => {
        const rejected = (url) => (url === "/course/send.php" ? { ok: false, url: "https://cses.fi/error" } : undefined);
        const page = await openSubmit({ network: rejected });
        page.$("#code").value = "x";
        await page.click(submitButton);

        expect(kinds(page)).toEqual(["fetch"]);
    });

    // Existing behaviour, kept on purpose: with a chosen file and an empty code box the file is
    // uploaded by the extension and the form is submitted by the browser as well.
    it("uploads a chosen file and still lets the form submit", async () => {
        const page = await openSubmit();
        attachFile(page, "solution.py", "print(1)");
        await page.click(submitButton);

        expect(kinds(page).sort()).toEqual(["fetch", "native form submit", "navigate"]);
        expect(posts(page)[0][3].at(-1)).toEqual(["file", { name: "code.cpp", type: "text/x-python", text: "print(1)" }]);
    });

    it("leaves an empty submission to the browser", async () => {
        const page = await openSubmit();
        await page.click(submitButton);

        expect(kinds(page)).toEqual(["native form submit"]);
    });

    it("falls back to the native submission when the form has no CSRF token", async () => {
        const content = submitForm.replace('name="csrf_token"', 'name="other"');
        const page = await openSubmit({ html: submitPage({ content }) });
        page.$("#code").value = "x";
        await page.click(submitButton);

        expect(kinds(page)).toContain("native form submit");
        expect(kinds(page)).not.toContain("fetch");
    });

    it("submits with Ctrl+Enter", async () => {
        const page = await openSubmit();
        page.$("#code").value = "int main() {}";
        const event = await page.keydown({ key: "Enter", ctrlKey: true });

        expect(event.defaultPrevented).toBe(true);
        expect(kinds(page)).toEqual(["fetch", "navigate"]);
    });
});
