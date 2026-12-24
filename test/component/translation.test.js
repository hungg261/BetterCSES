import { beforeEach, describe, expect, it, vi } from "vitest";
import { addTranslationSection } from "../../src/features/translation/index.js";
import { translateStatement, wrapLooseInlineContent } from "../../src/features/translation/translate-statement.js";
import { taskPage } from "../support/fixtures.js";
import { usePage } from "../support/page.js";
import { memorySettings } from "../support/settings.js";

const upper = vi.fn(async (text) => text.toUpperCase());

// Braces matter: a hook that returns a function gets it called as its teardown.
beforeEach(() => {
    upper.mockClear();
});

describe("wrapLooseInlineContent", () => {
    it("wraps each run of loose text and inline elements in a paragraph", () => {
        usePage(`<div class="md">one <b>two</b> three<ul><li>list</li></ul>
  <em>four</em> five<p>six</p>   </div>`);
        const statement = document.querySelector(".md");
        wrapLooseInlineContent(document, statement);

        expect(Array.from(statement.children, (el) => `${el.tagName}:${el.textContent.trim()}`)).toEqual([
            "P:one two three",
            "UL:list",
            "P:four five",
            "P:six",
        ]);
    });

    it("adds nothing around whitespace and comments", () => {
        usePage('<div class="md">  <!-- note -->  <p>a</p>  </div>');
        const statement = document.querySelector(".md");
        const before = statement.innerHTML;
        wrapLooseInlineContent(document, statement);

        expect(statement.innerHTML).toBe(before);
    });
});

describe("translateStatement", () => {
    it("translates text but not formulas or code", async () => {
        usePage('<div class="content"><p>sum of <span class="math">n</span> and <code>k</code>.</p></div>');
        await translateStatement(document, upper);

        expect(upper).toHaveBeenCalledWith("sum of  MTH0XXX  and  MTH1XXX .");
        const paragraph = document.querySelector("p");
        expect(paragraph.querySelector(".math").textContent).toBe("n");
        expect(paragraph.querySelector("code").textContent).toBe("k");
        expect(paragraph.textContent).toBe("SUM OF  n  AND  k .");
    });

    it("skips empty elements, navigation lists and the sidebar", async () => {
        usePage(`<div class="content"><p>  </p><ul class="nav"><li>Task</li></ul>
<div class="sidebar"><p>side</p></div><ul><li>keep</li></ul></div>`);
        await translateStatement(document, upper);

        expect(upper.mock.calls).toEqual([["keep"]]);
    });

    it("works from the original content when run again", async () => {
        usePage('<div class="content"><p>word</p></div>');
        await translateStatement(document, async (text) => `[vi] ${text}`);
        await translateStatement(document, async (text) => `[fr] ${text}`);

        expect(document.querySelector("p").textContent).toBe("[fr] word");
    });

    it("never turns attribute text found on the page into markup", async () => {
        const planted = "&lt;code&gt;&lt;img src=x onerror=alert(1)&gt;&lt;/code&gt;";
        usePage(`<div class="content"><p data-original-html="${planted}">safe</p></div>`);
        await translateStatement(document, upper);

        expect(document.querySelector("img")).toBeNull();
        expect(document.querySelector("p").textContent).toBe("SAFE");
    });
});

describe("translation section", () => {
    const setup = (translate = upper) => {
        const translator = { translate: vi.fn(translate) };
        const reload = vi.fn();
        addTranslationSection({ document, translator, reload });
        const select = document.querySelector("#translate-container select");
        const choose = (value) => {
            select.value = value;
            select.dispatchEvent(new Event("change"));
        };
        return { translator, reload, select, choose };
    };

    beforeEach(() => usePage(taskPage()));

    it("offers the supported languages, starting with the original", () => {
        const { select } = setup();

        expect(Array.from(select.options, (o) => o.value)).toEqual(["en", "vi", "zh-CN", "fr", "ru"]);
        expect(select.value).toBe("en");
    });

    it("translates into the chosen language and locks the selector meanwhile", async () => {
        const { translator, select, choose } = setup();
        choose("zh-CN");
        expect(select.disabled).toBe(true);

        await vi.waitFor(() => expect(select.disabled).toBe(false));
        expect(translator.translate).toHaveBeenCalledWith("Input:", "zh-CN");
    });

    it("reloads the page for the original language", () => {
        const { translator, reload, choose } = setup();
        choose("en");

        expect(reload).toHaveBeenCalledOnce();
        expect(translator.translate).not.toHaveBeenCalled();
    });

    it("adds nothing without a sidebar", () => {
        usePage(taskPage({ withSidebar: false }));
        addTranslationSection({ document, translator: { translate: upper }, reload: vi.fn() });

        expect(document.querySelector("#translate-container")).toBeNull();
    });
});

describe("automatic translation", () => {
    const page = "/problemset/task/1083";
    const views = () => {
        const kept = new Set();
        return { keep: vi.fn((path) => kept.add(path)), take: vi.fn((path) => kept.delete(path)) };
    };
    // Its own function every time: vi.fn() handed a mock gives that same mock back, calls included.
    const shout = async (text) => text.toUpperCase();
    const setup = ({ translateTo = "vi", automatic = true, originalView = views(), translate = shout } = {}) => {
        usePage(taskPage());
        const settings = memorySettings({ translateTo });
        const translator = { translate: vi.fn(translate) };
        const reload = vi.fn();
        addTranslationSection(
            { document, pathname: page, translator, reload, settings, originalView },
            { automatic }
        );
        const select = document.querySelector("#translate-container select");
        const choose = (value) => {
            select.value = value;
            select.dispatchEvent(new Event("change"));
        };
        const done = () => vi.waitFor(() => expect(select.disabled).toBe(false));
        return { settings, translator, reload, originalView, select, choose, done };
    };
    const languages = (translator) => [...new Set(translator.translate.mock.calls.map(([, language]) => language))];

    it("translates into the chosen language without being asked", async () => {
        const { translator, select, done } = setup();

        expect(select.value).toBe("vi");
        await done();
        expect(languages(translator)).toEqual(["vi"]);
        expect(document.querySelector(".content .md p").textContent).toBe("LOOSE BOLD INTRO.");
    });

    it.each([
        ["on a page that is not a task", { automatic: false }],
        ["while it is switched off", { translateTo: "off" }],
    ])("waits to be asked %s", async (_name, options) => {
        const { translator, select, done } = setup(options);
        await done();

        expect(select.value).toBe("en");
        expect(translator.translate).not.toHaveBeenCalled();
    });

    it("follows a language picked later, and leaves the page as it is when switched off", async () => {
        const { settings, translator, select, done } = setup({ translateTo: "off" });

        settings.set({ translateTo: "fr" });
        await done();
        expect([select.value, languages(translator)]).toEqual(["fr", ["fr"]]);

        translator.translate.mockClear();
        settings.set({ tags: false });
        settings.set({ translateTo: "off" });
        await done();
        expect(translator.translate).not.toHaveBeenCalled();
        expect(select.value).toBe("fr");
    });

    it("shows the statement as written after Original is chosen, for that one load", async () => {
        const originalView = views();
        const first = setup({ originalView });
        await first.done();
        first.choose("en");
        expect(first.originalView.keep).toHaveBeenCalledExactlyOnceWith(page);
        expect(first.reload).toHaveBeenCalledOnce();

        const reloaded = setup({ originalView });
        await reloaded.done();
        expect(reloaded.translator.translate).not.toHaveBeenCalled();

        const later = setup({ originalView });
        await later.done();
        expect(languages(later.translator)).toEqual(["vi"]);
    });

    it.each([
        ["nothing is translated automatically", { translateTo: "off" }],
        ["the page is not a task", { automatic: false }],
    ])("does not ask to keep the original when %s", async (_name, options) => {
        const { choose, originalView, reload, done } = setup(options);
        await done();
        choose("en");

        expect(originalView.keep).not.toHaveBeenCalled();
        expect(reload).toHaveBeenCalledOnce();
    });

    it("runs one translation after another and stays locked until the last one is done", async () => {
        const waiting = [];
        const { settings, translator, select } = setup({
            translate: (text) => new Promise((done) => waiting.push(() => done(text))),
        });
        const finishOne = async () => {
            waiting.shift()();
            await new Promise((done) => setTimeout(done));
        };

        settings.set({ translateTo: "ru" });
        await new Promise((done) => setTimeout(done));
        // The second translation has not started: only the first paragraph of the first is waiting.
        expect([waiting.length, languages(translator)]).toEqual([1, ["vi"]]);

        while (!languages(translator).includes("ru")) await finishOne();
        expect(select.disabled).toBe(true);
        while (waiting.length > 0) await finishOne();

        expect(select.disabled).toBe(false);
    });

    it("unlocks the selector when a translation fails", async () => {
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        const { done } = setup({ translate: async () => Promise.reject(new Error("quota")) });
        await done();

        expect(log).toHaveBeenCalledWith("BetterCSES: translation failed", expect.any(Error));
        log.mockRestore();
    });
});
