import { beforeEach, describe, expect, it, vi } from "vitest";
import { addTranslationSection } from "../../src/features/translation/index.js";
import { translateStatement, wrapLooseInlineContent } from "../../src/features/translation/translate-statement.js";
import { taskPage } from "../support/fixtures.js";
import { usePage } from "../support/page.js";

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
