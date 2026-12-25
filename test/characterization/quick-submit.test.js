// Quick Submit as shipped: js/main.js on a task page.

import { describe, expect, it } from "vitest";
import { taskPage } from "../support/fixtures.js";
import { openPage } from "./harness.js";

const TASK_URL = "https://cses.fi/problemset/task/1083";
const openTask = (options) => openPage({ url: TASK_URL, html: taskPage(), ...options });

const pressInCode = async (page, init) => {
    const event = new page.window.KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
    page.$(".ext-quick-code").dispatchEvent(event);
    await page.settle();
    return event;
};

describe("quick submit", () => {
    it("posts the code with the remembered choices and follows the result", async () => {
        const page = await openTask({ storage: { language: "C++", option: "C++17" } });
        page.$(".ext-quick-code").value = "int main() {}";
        const before = page.log.length;

        await pressInCode(page, { key: "Enter", ctrlKey: true });

        expect(page.log.slice(before)).toEqual([
            [
                "fetch",
                "/course/send.php",
                "POST",
                [
                    ["csrf_token", "token-123"],
                    ["task", "1083"],
                    ["lang", "C++"],
                    ["option", "C++17"],
                    ["target", "problemset"],
                    ["type", "course"],
                    ["file", { name: "code.cpp", type: "text/plain", text: "int main() {}" }],
                ],
            ],
            ["navigate", "https://cses.fi/problemset/result/999/"],
        ]);
    });

    it("saves the choices where the submit page looks for them", async () => {
        const page = await openTask();
        const before = page.log.length;

        await page.change(".ext-quick-language", "Python3");
        await page.change(".ext-quick-option", "CPython3");

        expect(page.log.slice(before)).toEqual([
            ["storage.set", { language: "Python3" }],
            ["storage.set", { option: "CPython3" }],
        ]);
    });

    it("stays on the page when the upload is refused", async () => {
        const refused = (url) => (url === "/course/send.php" ? { ok: false } : undefined);
        const page = await openTask({ network: refused, storage: { language: "C++" } });
        page.$(".ext-quick-code").value = "x";

        await page.click(".ext-quick-button");

        expect(page.$(".ext-quick-status").textContent).toContain("did not accept");
        expect(page.log.filter(([kind]) => kind === "navigate")).toEqual([]);
    });

    it("jumps to the code box with Alt+Q", async () => {
        const page = await openTask();

        const event = await page.keydown({ key: "q", code: "KeyQ", altKey: true });

        expect(event.defaultPrevented).toBe(true);
        expect(page.log.at(-1)).toEqual(["scrollIntoView", "ext-quick-submit"]);
        expect(page.document.activeElement).toBe(page.$(".ext-quick-code"));
    });

    it("is not offered to a visitor without the Submit tab", async () => {
        const signedOut = taskPage().replace(/<li><a href="\/problemset\/submit\/.*?<\/li>/, "");
        const page = await openTask({ html: signedOut });

        expect(page.$$(".ext-quick-submit")).toEqual([]);
        expect(page.log.filter(([, url]) => String(url).includes("/submit/"))).toEqual([]);
    });
});
