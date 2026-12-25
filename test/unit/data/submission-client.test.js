import { JSDOM } from "jsdom";
import { describe, expect, it, vi } from "vitest";
import { buildSubmissionForm, createSubmissionClient } from "../../../src/data/submission-client.js";
import { serverSubmitPage } from "../../support/fixtures.js";

const submission = {
    csrfToken: "t",
    problemId: "1068",
    language: "C++",
    option: "C++17",
    file: new Blob(["int main() {}"], { type: "text/plain" }),
};
const names = (form) => [...form.keys()];

describe("submission form", () => {
    it("carries the fields CSES expects, in order", async () => {
        const form = buildSubmissionForm(submission);

        expect(names(form)).toEqual(["csrf_token", "task", "lang", "option", "target", "type", "file"]);
        expect(Object.fromEntries([...form].filter(([name]) => name !== "file"))).toEqual({
            csrf_token: "t",
            task: "1068",
            lang: "C++",
            option: "C++17",
            target: "problemset",
            type: "course",
        });
        expect(form.get("file").name).toBe("code.cpp");
        await expect(form.get("file").text()).resolves.toBe("int main() {}");
    });

    it("names the file after the language", () => {
        const file = buildSubmissionForm({ ...submission, language: "Python3" }).get("file");

        expect(file.name).toBe("code.py");
    });

    it("leaves the option out when there is none, but keeps an empty one", () => {
        expect(names(buildSubmissionForm({ ...submission, option: null }))).not.toContain("option");
        expect(buildSubmissionForm({ ...submission, option: "" }).get("option")).toBe("");
    });
});

describe("submission client", () => {
    it("posts the form and hands back the response", async () => {
        const response = { ok: true, url: "r" };
        const fetch = vi.fn(async () => response);

        await expect(createSubmissionClient({ fetch }).submit(submission)).resolves.toBe(response);
        expect(fetch).toHaveBeenCalledWith("/course/send.php", { method: "POST", body: expect.any(FormData) });
    });

    it("lets network failures reach the caller", async () => {
        const fetch = async () => {
            throw new TypeError("offline");
        };

        await expect(createSubmissionClient({ fetch }).submit(submission)).rejects.toThrow("offline");
    });
});

describe("reading the submit page", () => {
    const parseHtml = (html) => new JSDOM(html).window.document;
    const page = serverSubmitPage({ id: 1068 });
    const load = (body, ok = true) => {
        const fetch = vi.fn(async () => ({ ok, text: async () => body }));
        return { fetch, result: createSubmissionClient({ fetch, parseHtml }).loadForm("1068") };
    };

    it("gets the submit page of the problem", async () => {
        const { fetch, result } = load(page);
        await result;

        expect(fetch).toHaveBeenCalledExactlyOnceWith("/problemset/submit/1068/");
    });

    it("reads the token, the languages and their options", async () => {
        const { csrfToken, languages } = await load(page).result;
        const byValue = Object.fromEntries(languages.map((language) => [language.value, language]));

        expect(csrfToken).toBe("token-123");
        expect(languages.map(({ label }) => label)).toEqual(
            ["?", "Assembly", "C", "C++", "Haskell", "Java", "Node.js", "Pascal", "Python3", "Ruby", "Rust", "Scala"]
        );
        expect(byValue["C++"]).toEqual({
            value: "C++",
            label: "C++",
            options: ["C++11", "C++17", "C++20", "C++23"],
            defaultOption: "C++20",
        });
        expect(byValue.Rust).toMatchObject({ options: ["2018", "2021"], defaultOption: "2021" });
        expect(byValue.Java).toMatchObject({ options: [], defaultOption: null });
    });

    it.each([
        ["is not there, as for a signed-out visitor", "Not Found", false],
        ["is a login page instead", "<form action=\"/login\"><input name=\"csrf_token\" value=\"t\"></form>", true],
        ["has no CSRF token", page.replace('name="csrf_token"', 'name="x"'), true],
        ["has no language list", page.replace('id="lang"', 'id="x"'), true],
        ["offers only the empty entry", page.replace(/<option value="[^"]+">[^<]*<\/option>/g, ""), true],
        ["no longer spells out its options", page.replace("var options", "const options"), true],
        ["fixes the language of the problem", page.replace("type[1068] = 0", "type[1068] = 1"), true],
    ])("gives no form when the page %s", async (_name, body, ok) => {
        await expect(load(body, ok).result).resolves.toBeNull();
    });

    it("lets network failures reach the caller", async () => {
        const fetch = async () => {
            throw new TypeError("offline");
        };

        await expect(createSubmissionClient({ fetch, parseHtml }).loadForm("1068")).rejects.toThrow("offline");
    });
});
