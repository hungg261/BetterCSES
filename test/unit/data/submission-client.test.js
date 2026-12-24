import { describe, expect, it, vi } from "vitest";
import { buildSubmissionForm, createSubmissionClient } from "../../../src/data/submission-client.js";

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
