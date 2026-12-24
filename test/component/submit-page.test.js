import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addCodeInput, handleSubmitButton } from "../../src/features/code-submission.js";
import { rememberLanguageSelection, restoreLanguageSelection } from "../../src/features/language-cache.js";
import { submitForm, submitPage } from "../support/fixtures.js";
import { usePage } from "../support/page.js";

const preferences = (stored = {}) => ({
    load: vi.fn(async () => stored),
    saveLanguage: vi.fn(async () => {}),
    saveOption: vi.fn(async () => {}),
});
const value = (selector) => document.querySelector(selector).value;

beforeEach(() => usePage(submitPage()));
afterEach(() => vi.useRealTimers());

describe("language cache", () => {
    it("applies the language first and the option after it", async () => {
        vi.useFakeTimers();
        const changes = [];
        for (const selector of ["#lang", "#option"]) {
            document.querySelector(selector).addEventListener("change", () => changes.push(value(selector)));
        }
        restoreLanguageSelection({ document, preferences: preferences({ language: "Python3", option: "C++20" }) });

        await vi.advanceTimersByTimeAsync(300);
        expect([value("#lang"), value("#option")]).toEqual(["Python3", "C++17"]);
        await vi.advanceTimersByTimeAsync(300);
        expect(value("#option")).toBe("C++20");
        expect(changes).toEqual(["Python3", "C++20"]);
    });

    it("keeps the restored option on a page that rebuilds the list when the language changes", async () => {
        vi.useFakeTimers();
        const option = document.querySelector("#option");
        document.querySelector("#lang").addEventListener("change", () => {
            option.innerHTML = '<option value="CPython3" selected>CPython3</option><option value="PyPy3">PyPy3</option>';
        });
        restoreLanguageSelection({ document, preferences: preferences({ language: "Python3", option: "PyPy3" }) });
        await vi.advanceTimersByTimeAsync(600);

        expect(value("#option")).toBe("PyPy3");
    });

    it("leaves the selector alone when the saved option is not offered", async () => {
        vi.useFakeTimers();
        const changed = vi.fn();
        document.querySelector("#option").addEventListener("change", changed);
        restoreLanguageSelection({ document, preferences: preferences({ language: "Python3", option: "C++98" }) });
        await vi.advanceTimersByTimeAsync(600);

        expect(value("#option")).toBe("C++17");
        expect(changed).not.toHaveBeenCalled();
    });

    it("keeps the page defaults when nothing is stored", async () => {
        vi.useFakeTimers();
        restoreLanguageSelection({ document, preferences: preferences() });
        await vi.advanceTimersByTimeAsync(600);

        expect([value("#lang"), value("#option")]).toEqual(["C++", "C++17"]);
    });

    it("saves every change", () => {
        const store = preferences();
        rememberLanguageSelection({ document, preferences: store });
        for (const selector of ["#lang", "#option"]) {
            document.querySelector(selector).dispatchEvent(new Event("change"));
        }

        expect(store.saveLanguage).toHaveBeenCalledWith("C++");
        expect(store.saveOption).toHaveBeenCalledWith("C++17");
    });

    it("stays out of the way when the page has no selectors", async () => {
        usePage("<form></form>");
        const store = preferences();
        await restoreLanguageSelection({ document, preferences: store });
        rememberLanguageSelection({ document, preferences: store });

        expect(store.load).not.toHaveBeenCalled();
    });
});

describe("code input", () => {
    it("inserts a focused text area into the form", () => {
        addCodeInput({ document });
        const area = document.querySelector("form > textarea#code");

        expect(document.activeElement).toBe(area);
        expect(area.nextElementSibling.name).toBe("type");
    });

    it("does nothing without a form", () => {
        usePage("<p>Please log in</p>");
        addCodeInput({ document });

        expect(document.querySelector("textarea")).toBeNull();
    });
});

describe("submit button", () => {
    const setup = ({ response = { ok: true, url: "https://cses.fi/problemset/result/1/" }, pathname } = {}) => {
        const submissions = { submit: vi.fn(async () => response) };
        const navigate = vi.fn();
        handleSubmitButton({ document, pathname: pathname ?? "/problemset/submit/1083/", submissions, navigate });
        addCodeInput({ document });

        const native = vi.fn((event) => event.preventDefault());
        document.querySelector("form")?.addEventListener("submit", native);
        const click = async () => {
            document.querySelector("input[type='submit']").click();
            await new Promise((done) => setTimeout(done));
        };
        const type = (code) => (document.querySelector("#code").value = code);
        return { submissions, navigate, native, click, type };
    };
    const choose = (file) =>
        Object.defineProperty(document.querySelector("input[type='file']"), "files", { value: [file] });

    it("sends the pasted code instead of the form and follows the response", async () => {
        const { submissions, navigate, native, click, type } = setup();
        type("int main() {}");
        await click();

        expect(submissions.submit).toHaveBeenCalledWith({
            csrfToken: "token-123",
            problemId: "1083",
            language: "C++",
            option: "C++17",
            file: expect.any(Blob),
        });
        expect(native).not.toHaveBeenCalled();
        expect(navigate).toHaveBeenCalledWith("https://cses.fi/problemset/result/1/");
    });

    it("sends no option when the selector is disabled", async () => {
        const { submissions, click, type } = setup();
        document.querySelector("#option").disabled = true;
        type("x");
        await click();

        expect(submissions.submit.mock.calls[0][0].option).toBeNull();
    });

    it("does not navigate after a refused upload", async () => {
        const { navigate, click, type } = setup({ response: { ok: false } });
        type("x");
        await click();

        expect(navigate).not.toHaveBeenCalled();
    });

    it("leaves a chosen file to the form, so that it is sent only once", async () => {
        const { submissions, native, click } = setup();
        choose(new File(["print()"], "a.py"));
        await click();

        expect(submissions.submit).not.toHaveBeenCalled();
        expect(native).toHaveBeenCalledOnce();
    });

    it("sends only the pasted code when a file is chosen as well", async () => {
        const { submissions, native, click, type } = setup();
        choose(new File(["print()"], "a.py"));
        type("int main() {}");
        await click();

        expect(submissions.submit).toHaveBeenCalledOnce();
        await expect(submissions.submit.mock.calls[0][0].file.text()).resolves.toBe("int main() {}");
        expect(native).not.toHaveBeenCalled();
    });

    it("leaves an empty form to the browser", async () => {
        const { submissions, native, click } = setup();
        await click();

        expect(submissions.submit).not.toHaveBeenCalled();
        expect(native).toHaveBeenCalledOnce();
    });

    it("sends nothing when the address names no problem", async () => {
        const { submissions, native, click, type } = setup({ pathname: "/problemset/submit/" });
        type("x");
        await click();

        expect(submissions.submit).not.toHaveBeenCalled();
        expect(native).not.toHaveBeenCalled();
    });

    it.each([
        ["the CSRF token", submitForm.replace('name="csrf_token"', 'name="x"')],
        ["the language", submitForm.replace('id="lang"', 'id="x"')],
    ])("lets the browser submit when %s is missing", async (_label, content) => {
        usePage(submitPage({ content }));
        const { submissions, native, click, type } = setup();
        const errors = [];
        const onError = (event) => {
            event.preventDefault();
            errors.push(event.error.message);
        };
        window.addEventListener("error", onError);
        type("x");
        await click();
        window.removeEventListener("error", onError);

        expect(errors).toEqual([expect.stringContaining("Missing element")]);
        expect(submissions.submit).not.toHaveBeenCalled();
        expect(native).toHaveBeenCalledOnce();
    });

    it("does nothing on a page without a submit button", () => {
        usePage("<form></form>");

        expect(() =>
            handleSubmitButton({ document, pathname: "/", submissions: {}, navigate: vi.fn() })
        ).not.toThrow();
    });
});
