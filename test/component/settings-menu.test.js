import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS } from "../../src/core/settings.js";
import { addSettingsMenu } from "../../src/features/settings-menu/index.js";
import { taskPage } from "../support/fixtures.js";
import { usePage } from "../support/page.js";
import { memorySettings, memoryStorage } from "../support/settings.js";

let listeners;
beforeEach(() => {
    usePage(taskPage());
    listeners = new AbortController();
    const listen = document.addEventListener.bind(document);
    vi.spyOn(document, "addEventListener").mockImplementation((type, listener) =>
        listen(type, listener, { signal: listeners.signal })
    );
});
afterEach(() => {
    listeners.abort();
    vi.restoreAllMocks();
});

const $ = (selector) => document.querySelector(selector);
const button = () => $(".ext-settings-button");
const panel = () => $(".ext-settings");
const isOpen = () => panel() !== null && !panel().hidden;
const control = (key) => $(`[data-setting="${key}"]`);
const settle = () => new Promise((done) => setTimeout(done));
const key = (init) => {
    const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
    document.body.dispatchEvent(event);
    return event;
};
const altComma = () => key({ key: ",", code: "Comma", altKey: true });
const pressMouse = (target) => target.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
const choose = (select, value) => {
    select.value = value;
    select.dispatchEvent(new Event("change"));
};

const setup = ({ values, storage = memoryStorage() } = {}) => {
    const settings = memorySettings(values, storage);
    const window = {
        addEventListener: (type, listener) => globalThis.window.addEventListener(type, listener, { signal: listeners.signal }),
    };
    addSettingsMenu({ window, document, settings });
    return { settings, storage };
};

describe("the settings button", () => {
    it("sits in the bottom left corner, with nothing else on the page until it is used", () => {
        setup();

        expect(button().title).toBe("BetterCSES settings (Alt+,)");
        expect([button().type, button().getAttribute("aria-label"), button().getAttribute("aria-expanded")]).toEqual([
            "button",
            "BetterCSES settings",
            "false",
        ]);
        expect([button().style.position, button().style.left, button().style.bottom]).toEqual(["fixed", "30px", "30px"]);
        expect(panel()).toBeNull();
    });

    it.each([
        ["a click", () => button().click()],
        ["Alt+,", altComma],
    ])("opens and closes the panel with %s", (_name, toggle) => {
        setup();

        toggle();
        expect(isOpen()).toBe(true);
        expect(button().getAttribute("aria-expanded")).toBe("true");
        expect(document.activeElement).toBe(panel());

        toggle();
        expect(isOpen()).toBe(false);
        expect(button().getAttribute("aria-expanded")).toBe("false");
    });

    it("keeps Alt+, from the browser", () => {
        setup();

        expect(altComma().defaultPrevented).toBe(true);
    });
});

describe("the open panel", () => {
    it.each([
        ["Escape", () => key({ key: "Escape" })],
        ["its close button", () => $(".ext-settings-close").click()],
        ["a press elsewhere on the page", () => pressMouse($(".content"))],
    ])("closes with %s", (_name, close) => {
        setup();
        button().click();

        close();

        expect(isOpen()).toBe(false);
    });

    it("stays open for presses inside it and on its button", () => {
        setup();
        button().click();

        pressMouse(control("tags"));
        pressMouse(button());

        expect(isOpen()).toBe(true);
    });

    it("gives the focus back to the button when it closes from inside, and only then", () => {
        setup();
        button().click();
        control("tags").focus();
        key({ key: "Escape" });
        expect(document.activeElement).toBe(button());

        button().click();
        const link = $(".nav.sidebar a");
        link.focus();
        key({ key: "Escape" });
        expect(document.activeElement).toBe(link);
    });

    it("offers every setting except the order remembered by the flat list itself", () => {
        setup();
        button().click();

        expect([...panel().querySelectorAll("[data-setting]")].map((element) => element.dataset.setting)).toEqual(
            Object.keys(DEFAULT_SETTINGS).filter((name) => name !== "flatSort")
        );
        expect([...panel().querySelectorAll('[role="group"]')].map((group) => group.getAttribute("aria-label"))).toEqual([
            "Problem page",
            "Code and submitting",
            "Navigation",
            "Problem list",
        ]);
    });

    it("cannot be taken for part of a problem page or list", () => {
        setup();
        button().click();

        expect(panel().querySelector("h2, p, li")).toBeNull();
        expect(panel().closest(".content, .sidebar, form")).toBeNull();
        expect([...panel().querySelectorAll("button")].map((element) => element.type)).toEqual(["button", "button"]);
    });

    it("shows the settings as they are", () => {
        setup({ values: { tags: false, translateTo: "vi", indent: "tab", flatList: true } });
        button().click();

        expect([control("tags").checked, control("tips").checked, control("flatList").checked]).toEqual([
            false,
            true,
            true,
        ]);
        expect([control("translateTo").value, control("indent").value]).toEqual(["vi", "tab"]);
    });

    it("saves each change as it is made", async () => {
        const { settings, storage } = setup();
        button().click();

        control("tags").click();
        choose(control("indent"), "2");
        await settle();

        expect(settings.get()).toMatchObject({ tags: false, indent: "2" });
        expect(storage.stored.settings).toEqual({ tags: false, indent: "2" });
    });

    it("restores the defaults", async () => {
        const { settings, storage } = setup({ values: { tags: false, translateTo: "fr", flatSort: "solvers" } });
        button().click();

        $(".ext-settings-reset").click();
        await settle();

        expect(settings.get()).toEqual(DEFAULT_SETTINGS);
        expect(storage.stored.settings).toEqual(DEFAULT_SETTINGS);
        expect([control("tags").checked, control("translateTo").value]).toEqual([true, "off"]);
    });

    it("keeps up with a change made elsewhere on the page", () => {
        const { settings } = setup();
        button().click();

        settings.set({ flatList: true });

        expect(control("flatList").checked).toBe(true);
    });

    it("shows what another tab saved, when it is opened", async () => {
        const storage = memoryStorage();
        setup({ storage });
        await settle();
        storage.stored.settings = { backToTop: false };

        button().click();
        await settle();

        expect(control("backToTop").checked).toBe(false);
    });

    it("opens with what the page already knows when storage cannot be read", async () => {
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        const storage = memoryStorage();
        setup({ values: { tags: false }, storage });
        await settle();
        storage.get = async () => Promise.reject(new Error("context invalidated"));

        button().click();
        await settle();

        expect([isOpen(), control("tags").checked]).toEqual([true, false]);
        expect(log).toHaveBeenCalledWith("BetterCSES: the settings could not be read", expect.any(Error));
    });

    it("leaves Escape alone once closed", () => {
        setup();
        button().click();
        button().click();

        expect(key({ key: "Escape" }).defaultPrevented).toBe(false);
        expect(isOpen()).toBe(false);
    });
});
