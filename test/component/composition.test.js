// The composition root, the routing of features and the popup.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bootstrap } from "../../src/content/bootstrap.js";
import { createServices } from "../../src/content/services.js";
import { createSettingsStore } from "../../src/core/settings-store.js";
import { createSettingsRepository } from "../../src/data/settings-repository.js";
import { initSearchForm } from "../../src/popup/search-form.js";
import { listPage, resultPage, serverSubmitPage, submitPage, taskPage } from "../support/fixtures.js";
import { usePage } from "../support/page.js";
import { memorySettings } from "../support/settings.js";

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe("bootstrap", () => {
    const fakeServices = (path, overrides) => ({
        window: Object.assign(new EventTarget(), { location: { pathname: path }, scrollY: 0 }),
        document,
        url: `https://cses.fi${path}`,
        pathname: path,
        navigate: vi.fn(),
        reload: vi.fn(),
        confirm: vi.fn(),
        copyText: vi.fn(async () => {}),
        random: () => 0,
        metadata: { getTags: vi.fn(async () => ["dp"]), getTips: vi.fn(async () => ["tip"]) },
        preferences: { load: vi.fn(async () => ({})), saveLanguage: vi.fn(), saveOption: vi.fn() },
        drafts: { load: () => "", save: vi.fn() },
        settings: memorySettings(),
        originalView: { keep: vi.fn(), take: () => false },
        translator: { translate: vi.fn() },
        submissions: {
            loadForm: vi.fn(async () => ({
                csrfToken: "t",
                languages: [{ value: "C++", label: "C++", options: [], defaultOption: null }],
            })),
            submit: vi.fn(),
        },
        ...overrides,
    });
    const present = () =>
        Object.entries({
            styles: "head style",
            settingsMenu: "button.ext-settings-button",
            backToTop: 'button[title="Back to Top"]',
            navigation: 'button[title="Next Problem"]',
            samples: ".ext-pre-wrapper",
            quickSubmit: ".ext-quick-submit",
            translation: "#translate-container",
            metadata: ".nav.sidebar details",
            codeInput: "#code",
            dashboard: ".ext-dashboard",
            copyCode: ".content .nav li + li a",
        })
            .filter(([, selector]) => document.querySelector(selector))
            .map(([name]) => name);
    const start = async (html, path, overrides) => {
        usePage(html);
        const services = fakeServices(path, overrides);
        await bootstrap(services);
        await new Promise((done) => setTimeout(done));
        return services;
    };

    it.each([
        ["/problemset/task/1083", taskPage(), ["navigation", "samples", "quickSubmit", "translation", "metadata"]],
        ["/problemset/stats/1083/", taskPage(), ["navigation", "translation", "metadata"]],
        ["/problemset/submit/1083/", submitPage(), ["navigation", "codeInput"]],
        ["/problemset/", listPage(), ["dashboard"]],
        ["/problemset/result/1/", resultPage(), ["copyCode"]],
        ["/", resultPage(), []],
    ])("starts the features of %s", async (path, html, features) => {
        await start(html, path);

        expect(present()).toEqual(["styles", "settingsMenu", "backToTop", ...features]);
    });

    it("keeps going when one feature fails", async () => {
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        const metadata = {
            getTags: async () => Promise.reject(new Error("no tags")),
            getTips: async () => ["tip"],
        };
        await start(taskPage(), "/problemset/task/1083", {
            metadata,
            copyText: undefined,
        });

        expect(log).toHaveBeenCalledWith("BetterCSES: tags failed", expect.any(Error));
        expect(document.querySelector(".nav.sidebar li").textContent).toBe("tip");
    });

    const hiddenClasses = () => [...document.documentElement.classList].filter((name) => name.startsWith("ext-off-"));

    it("marks on <html> what the settings switch off, and keeps that up to date", async () => {
        const settings = memorySettings({ tags: false, backToTop: false });
        await start(taskPage(), "/problemset/task/1083", { settings });

        expect(hiddenClasses()).toEqual(["ext-off-tags", "ext-off-backToTop"]);
        await settings.set({ tags: true, tips: false });
        expect(hiddenClasses()).toEqual(["ext-off-backToTop", "ext-off-tips"]);
        document.documentElement.removeAttribute("class");
    });

    it("asks CSES for nothing until Quick Submit is switched on, then starts it once", async () => {
        const settings = memorySettings({ quickSubmit: false });
        const { submissions } = await start(taskPage(), "/problemset/task/1083", { settings });

        expect(submissions.loadForm).not.toHaveBeenCalled();
        expect(present()).not.toContain("quickSubmit");

        await settings.set({ quickSubmit: true });
        await settings.set({ quickSubmit: false });
        await settings.set({ quickSubmit: true });
        await new Promise((done) => setTimeout(done));

        expect(submissions.loadForm).toHaveBeenCalledOnce();
        expect(document.querySelectorAll(".ext-quick-submit")).toHaveLength(1);
        document.documentElement.removeAttribute("class");
    });

    it("starts the features with the defaults when the settings cannot be read", async () => {
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        const storage = { get: async () => Promise.reject(new Error("no storage")), set: async () => {} };
        await start(taskPage(), "/problemset/task/1083", {
            settings: createSettingsStore(createSettingsRepository(storage)),
        });

        expect(log).toHaveBeenCalledWith("BetterCSES: settings failed", expect.any(Error));
        expect(present()).toContain("quickSubmit");
        expect(hiddenClasses()).toEqual([]);
    });
});

describe("createServices", () => {
    const fakeWindow = () => ({
        document,
        location: { href: "https://cses.fi/problemset/task/1", pathname: "/problemset/task/1", assign: vi.fn(), reload: vi.fn() },
        confirm: vi.fn(() => true),
    });
    const extension = (id) => ({
        runtime: { getURL: vi.fn((path) => `${id}://${path}`) },
        storage: { local: { get: vi.fn(async () => ({})), set: vi.fn(async () => {}) } },
    });

    beforeEach(() => vi.stubGlobal("chrome", extension("chrome")));

    it("connects the page to the browser", async () => {
        const writeText = vi.fn(async () => {});
        vi.stubGlobal("navigator", { clipboard: { writeText } });
        const window = fakeWindow();
        const services = createServices(window);

        expect([services.url, services.pathname]).toEqual(["https://cses.fi/problemset/task/1", "/problemset/task/1"]);
        services.navigate("u");
        services.reload();
        expect(services.confirm("sure?")).toBe(true);
        await services.copyText("text");
        await services.preferences.saveLanguage("C++");
        await services.settings.set({ tags: false });

        expect(window.location.assign).toHaveBeenCalledWith("u");
        expect(window.location.reload).toHaveBeenCalledOnce();
        expect(window.confirm).toHaveBeenCalledWith("sure?");
        expect(writeText).toHaveBeenCalledWith("text");
        expect(chrome.storage.local.set).toHaveBeenCalledWith({ language: "C++" });
        expect(chrome.storage.local.set).toHaveBeenCalledWith({ settings: { tags: false } });
        expect(services.random()).toBeLessThan(1);
    });

    it.each([
        ["chrome", false],
        ["browser", true],
    ])("resolves bundled files through `%s`", async (name, hasBrowser) => {
        if (hasBrowser) vi.stubGlobal("browser", extension("browser"));
        const fetch = vi.fn(async (url) => {
            if (url.startsWith("https://")) throw new TypeError("offline");
            return { json: async () => ({ 1: [url] }) };
        });
        vi.stubGlobal("fetch", fetch);
        const services = createServices(fakeWindow());

        await expect(services.metadata.getTags("1")).resolves.toEqual([`${name}://database/tags.json`]);
    });

    it("sends translations and submissions through fetch", async () => {
        const fetch = vi.fn(async () => ({ json: async () => [[["ok"]]] }));
        vi.stubGlobal("fetch", fetch);
        const services = createServices(fakeWindow());

        await services.translator.translate("a", "vi");
        await services.submissions.submit({ csrfToken: "t", problemId: "1", language: "C", option: null, file: new Blob() });

        expect(fetch.mock.calls.map(([url]) => url.split("?")[0])).toEqual([
            "https://translate.googleapis.com/translate_a/single",
            "/course/send.php",
        ]);
    });

    it("reads the submit page without running it, and keeps drafts in the tab's storage", async () => {
        vi.stubGlobal("fetch", async () => ({ ok: true, text: async () => serverSubmitPage({ id: 1 }) }));
        const services = createServices({ ...fakeWindow(), sessionStorage });

        const form = await services.submissions.loadForm("1");
        services.drafts.save("1", "code");

        expect(form.csrfToken).toBe("token-123");
        expect(window.checkSelects).toBeUndefined();
        expect(sessionStorage.getItem("bettercses:draft:1")).toBe("code");
        services.originalView.keep("/problemset/task/1");
        expect(services.originalView.take("/problemset/task/1")).toBe(true);
        sessionStorage.clear();
    });
});

describe("popup search form", () => {
    const setup = () => {
        usePage('<input id="problemInput"><button id="searchBtn">Jump</button>');
        const openTab = vi.fn();
        initSearchForm({ document, openTab });
        const input = document.querySelector("input");
        return {
            openTab,
            input,
            click: () => document.querySelector("button").click(),
            press: (key) => input.dispatchEvent(new KeyboardEvent("keypress", { key })),
        };
    };

    it("opens the target on click and on Enter", () => {
        const { openTab, input, click, press } = setup();
        input.value = "1068";
        click();
        press("Enter");
        press("x");

        expect(openTab.mock.calls).toEqual(Array(2).fill(["https://cses.fi/problemset/task/1068"]));
    });

    it("ignores a blank query", () => {
        const { openTab, click } = setup();
        click();

        expect(openTab).not.toHaveBeenCalled();
    });

    it("fails loudly when the popup markup is missing", () => {
        usePage("");

        expect(() => initSearchForm({ document, openTab: vi.fn() })).toThrow("Missing element: #problemInput");
    });
});
