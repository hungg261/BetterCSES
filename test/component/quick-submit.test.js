// Quick Submit on the task page, with the real submission client and repositories: only fetch and
// the extension storage are faked.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDraftRepository } from "../../src/data/draft-repository.js";
import { createPreferencesRepository } from "../../src/data/preferences-repository.js";
import { createSubmissionClient } from "../../src/data/submission-client.js";
import { addQuickSubmit } from "../../src/features/quick-submit/index.js";
import { addSubmitHotkey } from "../../src/features/submit-hotkey.js";
import { translateStatement } from "../../src/features/translation/translate-statement.js";
import { injectStyles } from "../../src/ui/styles.js";
import { serverSubmitPage, taskPage } from "../support/fixtures.js";
import { usePage } from "../support/page.js";
import { memorySettings } from "../support/settings.js";

const RESULT_URL = "https://cses.fi/problemset/result/999/";
const accepted = async () => ({ ok: true, url: RESULT_URL });
const neverAnswers = () => new Promise(() => {});

let listeners;
beforeEach(() => {
    listeners = new AbortController();
    Element.prototype.scrollIntoView = vi.fn();
    sessionStorage.clear();
});
afterEach(() => {
    listeners.abort();
    delete Element.prototype.scrollIntoView;
    delete document.execCommand;
});

/** The real window, so that keys bubble up to it, with its listeners removed after each test. */
const scopedWindow = (pathname) => ({
    location: { pathname },
    addEventListener: (type, listener) => window.addEventListener(type, listener, { signal: listeners.signal }),
});

async function setup({
    html = taskPage(),
    pathname = "/problemset/task/1083",
    stored = {},
    submitPage = serverSubmitPage(),
    upload = accepted,
    settings = memorySettings(),
} = {}) {
    usePage(html);
    const fetch = vi.fn(async (url, init) =>
        init?.method === "POST" ? upload() : { ok: submitPage !== null, text: async () => submitPage }
    );
    const storage = { get: vi.fn(async () => stored), set: vi.fn(async () => {}) };
    const deps = {
        window: scopedWindow(pathname),
        document,
        pathname,
        navigate: vi.fn(),
        submissions: createSubmissionClient({
            fetch,
            parseHtml: (source) => new DOMParser().parseFromString(source, "text/html"),
        }),
        preferences: createPreferencesRepository(storage),
        drafts: createDraftRepository(() => sessionStorage),
        settings,
    };
    await addQuickSubmit(deps);

    const uploads = () => fetch.mock.calls.filter(([, init]) => init?.method === "POST").map(([, init]) => init.body);
    return { ...deps, fetch, storage, uploads };
}

const $ = (selector) => document.querySelector(selector);
const panel = () => $(".ext-quick-submit");
const codeBox = () => $(".ext-quick-code");
const languageSelect = () => $(".ext-quick-language");
const optionSelect = () => $(".ext-quick-option");
const optionField = () => optionSelect().closest("label");
const submitButton = () => $(".ext-quick-button");
const statusText = () => $(".ext-quick-status").textContent;
const statusLink = () => $(".ext-quick-status a")?.getAttribute("href");
const values = (select) => [...select.options].map((option) => option.value);

const settle = () => new Promise((done) => setTimeout(done));
const choose = (select, value) => {
    select.value = value;
    select.dispatchEvent(new Event("change"));
};
const type = (text) => {
    codeBox().value = text;
    codeBox().dispatchEvent(new Event("input"));
};
const press = async (target, init) => {
    const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
    target.dispatchEvent(event);
    await settle();
    return event;
};
const click = async () => {
    submitButton().click();
    await settle();
};

describe("the panel", () => {
    it("sits open right below the statement, without taking the focus", async () => {
        await setup();

        expect($(".content .md").nextElementSibling).toBe(panel());
        expect(panel().querySelector("h2").textContent).toBe("Quick Submit");
        expect([...panel().querySelectorAll("textarea, select, button")].map((element) => element.className)).toEqual([
            "ext-quick-code",
            "ext-quick-language",
            "ext-quick-option",
            "ext-quick-button",
        ]);
        expect(panel().closest("details, [hidden]")).toBeNull();
        expect(submitButton().type).toBe("button");
        expect(document.activeElement).toBe(document.body);
    });

    it("offers the languages of the problem's submit page, with none chosen", async () => {
        const { fetch } = await setup();

        expect(fetch).toHaveBeenCalledExactlyOnceWith("/problemset/submit/1083/");
        expect(values(languageSelect())).toEqual([
            "",
            "Assembly",
            "C",
            "C++",
            "Haskell",
            "Java",
            "Node.js",
            "Pascal",
            "Python3",
            "Ruby",
            "Rust",
            "Scala",
        ]);
        expect(languageSelect().value).toBe("");
        expect(optionField().hidden).toBe(true);
    });

    it("goes to the end of a page without the usual statement block", async () => {
        await setup({ html: taskPage({ content: "<pre>raw</pre>" }) });

        expect($(".content").lastElementChild).toBe(panel());
    });

    it.each([
        ["for a visitor who is not signed in", { html: taskPage().replace(/<li><a href="\/problemset\/submit\/.*?<\/li>/, "") }],
        ["on the statistics page", { pathname: "/problemset/stats/1083/" }],
        ["on the submit page", { pathname: "/problemset/submit/1083/" }],
        ["on a contest task", { pathname: "/694/task/A" }],
        ["on a page without content", { html: '<div class="nav"><a href="/problemset/submit/1083/">Submit</a></div>' }],
    ])("is not there and requests nothing %s", async (_name, options) => {
        const { fetch } = await setup(options);

        expect(panel()).toBeNull();
        expect(fetch).not.toHaveBeenCalled();
    });

    it.each([
        ["is missing", null],
        ["is a login page", "<p>Please log in</p>"],
        ["has no CSRF token", serverSubmitPage().replace('name="csrf_token"', 'name="x"')],
    ])("is not there when the submit page %s", async (_name, submitPage) => {
        await setup({ submitPage });

        expect(panel()).toBeNull();
    });
});

describe("language and option", () => {
    const chosen = () => [languageSelect().value, optionSelect().value];

    it("start from the remembered choices", async () => {
        await setup({ stored: { language: "Python3", option: "CPython3" } });

        expect(chosen()).toEqual(["Python3", "CPython3"]);
        expect(values(optionSelect())).toEqual(["CPython3", "PyPy3"]);
        expect(optionField().hidden).toBe(false);
    });

    it("fall back to CSES's default when the remembered option belongs to another language", async () => {
        await setup({ stored: { language: "Python3", option: "C++17" } });

        expect(chosen()).toEqual(["Python3", "PyPy3"]);
    });

    it("ignore a remembered language the problem does not offer", async () => {
        await setup({ stored: { language: "Python2", option: "PyPy2" } });

        expect(languageSelect().value).toBe("");
        expect(optionField().hidden).toBe(true);
    });

    it("are saved when changed, and not merely when shown", async () => {
        const { storage } = await setup({ stored: { language: "C++" } });
        expect(storage.set).not.toHaveBeenCalled();

        choose(languageSelect(), "Python3");
        choose(optionSelect(), "CPython3");

        expect(storage.set.mock.calls).toEqual([[{ language: "Python3" }], [{ option: "CPython3" }]]);
    });

    it("come back to the option chosen for a language", async () => {
        await setup({ stored: { language: "C++" } });
        choose(languageSelect(), "Python3");
        choose(optionSelect(), "CPython3");
        choose(languageSelect(), "C++");
        expect(chosen()).toEqual(["C++", "C++20"]);

        choose(languageSelect(), "Python3");

        expect(chosen()).toEqual(["Python3", "CPython3"]);
    });

    it("show no Option field for a language without options", async () => {
        await setup({ stored: { language: "C++" } });
        choose(languageSelect(), "Java");

        expect(optionField().hidden).toBe(true);
        expect(values(optionSelect())).toEqual([]);
    });
});

describe("the code box", () => {
    it("keeps the code of each problem across a reload", async () => {
        await setup();
        type("int main() {}");

        await setup();
        expect(codeBox().value).toBe("int main() {}");

        await setup({ pathname: "/problemset/task/1068", html: taskPage({ id: 1068 }) });
        expect(codeBox().value).toBe("");
    });

    it("indents with Tab instead of moving on", async () => {
        const { drafts } = await setup();
        type("int x;");
        codeBox().focus();
        codeBox().setSelectionRange(0, 0);

        const event = await press(codeBox(), { key: "Tab" });

        expect(event.defaultPrevented).toBe(true);
        expect([codeBox().value, codeBox().selectionStart]).toEqual(["    int x;", 4]);
        expect(drafts.load("1083")).toBe("    int x;");
    });

    it("indents the selected lines instead of replacing them", async () => {
        await setup();
        type("a\nb\nc");
        codeBox().setSelectionRange(0, 3);

        await press(codeBox(), { key: "Tab" });

        expect(codeBox().value).toBe("    a\n    b\nc");
        expect([codeBox().selectionStart, codeBox().selectionEnd]).toEqual([0, 11]);
    });

    it("edits through the browser's command, so that Ctrl+Z still works", async () => {
        await setup();
        document.execCommand = vi.fn(() => true);
        type("x");
        codeBox().setSelectionRange(1, 1);

        await press(codeBox(), { key: "Tab" });

        expect(document.execCommand).toHaveBeenCalledExactlyOnceWith("insertText", false, "    ");
        // The stub edits nothing, so neither must anything else.
        expect(codeBox().value).toBe("x");
    });

    it.each([{ shiftKey: true }, { ctrlKey: true }, { altKey: true }])("leaves Tab with %o to the browser", async (modifier) => {
        await setup();
        type("x");

        const event = await press(codeBox(), { key: "Tab", ...modifier });

        expect(event.defaultPrevented).toBe(false);
        expect(codeBox().value).toBe("x");
    });
});

describe("keyboard shortcuts", () => {
    it("brings the panel into view and the caret into the code box with Alt+Q", async () => {
        await setup();

        const event = await press(document.body, { key: "q", code: "KeyQ", altKey: true });

        expect(event.defaultPrevented).toBe(true);
        expect(panel().scrollIntoView).toHaveBeenCalledExactlyOnceWith({ behavior: "smooth", block: "center" });
        expect(document.activeElement).toBe(codeBox());
    });

    it("leaves other keys alone", async () => {
        await setup();

        const event = await press(document.body, { key: "q", code: "KeyQ" });

        expect(event.defaultPrevented).toBe(false);
        expect(document.activeElement).toBe(document.body);
    });

    /** With the page-wide hotkey running too, as it does on a real task page. */
    const setupWithHotkey = async () => {
        const context = await setup({ stored: { language: "C++" } });
        addSubmitHotkey(context);
        type("int main() {}");
        return context;
    };

    it.each([
        ["Ctrl+Enter in the code box", codeBox, { ctrlKey: true }],
        ["Cmd+Enter in the code box", codeBox, { metaKey: true }],
        ["Ctrl+Enter on the language field", languageSelect, { ctrlKey: true }],
    ])("submits with %s instead of leaving for the submit page", async (_name, target, modifier) => {
        const { uploads, navigate } = await setupWithHotkey();

        const event = await press(target(), { key: "Enter", ...modifier });

        expect(event.defaultPrevented).toBe(true);
        expect(uploads()).toHaveLength(1);
        expect(navigate.mock.calls).toEqual([[RESULT_URL]]);
    });

    it("leaves Ctrl+Enter outside the panel to the page-wide hotkey", async () => {
        const { uploads, navigate } = await setupWithHotkey();

        await press(document.body, { key: "Enter", ctrlKey: true });

        expect(uploads()).toEqual([]);
        expect(navigate).toHaveBeenCalledExactlyOnceWith("https://cses.fi/problemset/submit/1083/");
    });

    it("types a new line with Enter alone", async () => {
        const { uploads } = await setupWithHotkey();

        const event = await press(codeBox(), { key: "Enter" });

        expect(event.defaultPrevented).toBe(false);
        expect(uploads()).toEqual([]);
    });
});

describe("submitting", () => {
    const ready = async (options) => {
        const context = await setup({ stored: { language: "Python3" }, ...options });
        type("print(1)\n");
        return context;
    };
    const fields = (form) => [...form.keys()];

    it("sends what CSES's own form sends and follows the result", async () => {
        const { uploads, navigate, fetch } = await ready();

        await click();

        expect(fetch).toHaveBeenLastCalledWith("/course/send.php", { method: "POST", body: expect.any(FormData) });
        const [body] = uploads();
        expect(fields(body)).toEqual(["csrf_token", "task", "lang", "option", "target", "type", "file"]);
        expect(["csrf_token", "task", "lang", "option"].map((name) => body.get(name))).toEqual([
            "token-123",
            "1083",
            "Python3",
            "PyPy3",
        ]);
        expect(body.get("file").name).toBe("code.py");
        await expect(body.get("file").text()).resolves.toBe("print(1)\n");
        expect(navigate).toHaveBeenCalledExactlyOnceWith(RESULT_URL);
        expect(statusText()).toBe("Submitted. Opening the result...");
        // Stays locked while the browser leaves.
        expect(submitButton().disabled).toBe(true);
    });

    it("sends no option for a language without one", async () => {
        const { uploads } = await ready({ stored: { language: "Java" } });

        await click();

        expect(fields(uploads()[0])).not.toContain("option");
    });

    it("locks while sending, so that nothing is sent twice", async () => {
        const { uploads } = await ready({ upload: neverAnswers });

        await click();
        await click();
        await press(codeBox(), { key: "Enter", ctrlKey: true });

        expect(uploads()).toHaveLength(1);
        expect(submitButton().disabled).toBe(true);
        expect(statusText()).toBe("Submitting...");
    });

    it.each(["", "  \n\t "])("asks for code before sending %j", async (code) => {
        const { uploads } = await ready();
        type(code);

        await click();

        expect(uploads()).toEqual([]);
        expect(statusText()).toBe("Write or paste your code first.");
        expect($(".ext-quick-status").classList.contains("ext-quick-error")).toBe(true);
        expect(document.activeElement).toBe(codeBox());
    });

    it("asks for a language before sending", async () => {
        const { uploads } = await ready({ stored: {} });

        await click();

        expect(uploads()).toEqual([]);
        expect(statusText()).toBe("Choose a language first.");
        expect(document.activeElement).toBe(languageSelect());
    });

    it.each([
        ["an error status", { ok: false }],
        ["no redirect to a result", { ok: true, url: "https://cses.fi/course/send.php" }],
    ])("reports %s with a way out, and can try again", async (_name, response) => {
        const { uploads, navigate } = await ready({ upload: async () => response });

        await click();

        expect(statusText()).toBe("CSES did not accept the submission. Open the Submit page");
        expect(statusLink()).toBe("/problemset/submit/1083/");
        expect(navigate).not.toHaveBeenCalled();
        expect(submitButton().disabled).toBe(false);
        expect(codeBox().value).toBe("print(1)\n");

        await click();
        expect(uploads()).toHaveLength(2);
    });

    it("warns that the code may have arrived when the connection drops", async () => {
        const offline = async () => {
            throw new TypeError("offline");
        };
        const { navigate } = await ready({ upload: offline });

        await click();

        expect(statusText()).toBe("Connection lost. CSES may still have received your code. Check your results");
        expect(statusLink()).toBe("/problemset/view/1083/");
        expect(navigate).not.toHaveBeenCalled();
        expect(submitButton().disabled).toBe(false);
    });

    it("is usable again when Back restores the page", async () => {
        const { uploads } = await ready({ upload: neverAnswers });
        await click();

        window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: false }));
        expect(submitButton().disabled).toBe(true);
        window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));

        expect(submitButton().disabled).toBe(false);
        expect(statusText()).toBe("");
        await click();
        expect(uploads()).toHaveLength(2);
    });
});

describe("with the rest of the page", () => {
    it("is left alone by the translator", async () => {
        await setup({ upload: async () => ({ ok: false }), stored: { language: "C++" } });
        type("int main() {}");
        await click();
        const before = panel().outerHTML;
        const translate = vi.fn(async (text) => `[vi] ${text}`);

        await translateStatement(document, translate);

        expect(translate).toHaveBeenCalled();
        expect(panel().outerHTML).toBe(before);
    });

    /** What the extension's stylesheet declares for an element; later rules win, as here they do. */
    const declared = (element, property) =>
        [...document.querySelector("head style").sheet.cssRules]
            .filter((rule) => rule.selectorText && element.matches(rule.selectorText))
            .map((rule) => rule.style.getPropertyValue(property))
            .filter(Boolean)
            .at(-1) ?? "";

    const theme = (dark) => {
        const rel = (active) => (active ? "stylesheet" : "stylesheet alternate");
        document.getElementById("styles").setAttribute("rel", rel(!dark));
        document.getElementById("styles-dark").setAttribute("rel", rel(dark));
    };

    it("gets dark fields, scrollbar and error text with CSES's dark theme only", async () => {
        await setup();
        injectStyles(document);
        await click();
        const look = () => [
            declared(languageSelect(), "background-color"),
            declared(optionSelect(), "background-color"),
            declared(codeBox(), "color-scheme"),
            declared($(".ext-quick-status"), "color"),
        ];
        const light = look();

        theme(true);
        const dark = look();

        expect(light).toEqual(["", "", "", "rgb(220, 53, 69)"]);
        expect(dark).toEqual(["rgb(48, 48, 48)", "rgb(48, 48, 48)", "dark", "rgb(255, 138, 138)"]);
    });
});

describe("following the settings", () => {
    const pressAltQ = () => press(document.body, { key: "q", code: "KeyQ", altKey: true });

    it("types on Tab what is chosen at that moment", async () => {
        const settings = memorySettings({ indent: "2" });
        await setup({ settings });
        type("");

        await press(codeBox(), { key: "Tab" });
        expect(codeBox().value).toBe("  ");

        settings.set({ indent: "tab" });
        type("");
        await press(codeBox(), { key: "Tab" });
        expect(codeBox().value).toBe("\t");
    });

    it("leaves Ctrl+Enter alone while that is switched off, and stops announcing it", async () => {
        const settings = memorySettings({ submitShortcut: false });
        const { uploads } = await setup({ settings, stored: { language: "C++" } });
        type("int main() {}");

        const event = await press(codeBox(), { key: "Enter", ctrlKey: true });

        expect(event.defaultPrevented).toBe(false);
        expect(uploads()).toHaveLength(0);
        expect([codeBox().placeholder, submitButton().title]).toEqual(["Paste your code here...", "Submit"]);

        settings.set({ submitShortcut: true });
        expect([codeBox().placeholder, submitButton().title]).toEqual([
            "Paste your code here... (Ctrl+Enter submits)",
            "Submit (Ctrl+Enter)",
        ]);
        await press(codeBox(), { key: "Enter", ctrlKey: true });
        expect(uploads()).toHaveLength(1);
    });

    it("leaves Alt+Q alone while the panel is switched off", async () => {
        const settings = memorySettings();
        await setup({ settings });
        settings.set({ quickSubmit: false });

        const event = await pressAltQ();

        expect(event.defaultPrevented).toBe(false);
        expect(panel().scrollIntoView).not.toHaveBeenCalled();
        expect(document.activeElement).toBe(document.body);
    });
});
