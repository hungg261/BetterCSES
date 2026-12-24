// The controls that work on any page: back to top, submit hotkey, previous/next problem.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addBackToTopButton } from "../../src/features/back-to-top.js";
import { addProblemNavigation } from "../../src/features/problem-navigation.js";
import { addSubmitHotkey } from "../../src/features/submit-hotkey.js";
import { taskPage } from "../support/fixtures.js";
import { usePage } from "../support/page.js";
import { memorySettings } from "../support/settings.js";

/** A stand-in window, so that listeners do not pile up between tests. */
const fakeWindow = (pathname = "/problemset/task/1083") =>
    Object.assign(new EventTarget(), { scrollY: 0, scrollTo: vi.fn(), location: { pathname } });

beforeEach(() => usePage(""));
afterEach(() => vi.useRealTimers());

describe("back to top", () => {
    const setup = () => {
        vi.useFakeTimers();
        const window = fakeWindow();
        addBackToTopButton({ window, document });
        const button = document.querySelector("button");
        const scroll = (y) => {
            window.scrollY = y;
            window.dispatchEvent(new Event("scroll"));
        };
        return { window, button, scroll };
    };

    it("is hidden until the page is scrolled past 300px", () => {
        const { button, scroll } = setup();
        expect(button.style.display).toBe("none");

        scroll(300);
        expect(button.style.display).toBe("none");
        scroll(301);
        vi.advanceTimersByTime(10);
        expect([button.style.display, button.style.opacity]).toEqual(["block", "1"]);
    });

    it("fades out before it is removed from view", () => {
        const { button, scroll } = setup();
        scroll(500);
        vi.advanceTimersByTime(10);
        scroll(0);

        expect([button.style.display, button.style.opacity]).toEqual(["block", "0"]);
        vi.advanceTimersByTime(300);
        expect(button.style.display).toBe("none");
    });

    it("scrolls smoothly to the top", () => {
        const { window, button } = setup();
        button.click();

        expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    });
});

describe("submit hotkey", () => {
    let settings;
    beforeEach(() => (settings = memorySettings()));

    const press = (html, init = { key: "Enter", ctrlKey: true }) => {
        usePage(html);
        const window = fakeWindow();
        const navigate = vi.fn();
        addSubmitHotkey({ window, document, navigate, settings });
        const event = new KeyboardEvent("keydown", { cancelable: true, ...init });
        window.dispatchEvent(event);
        return { event, navigate };
    };
    const link = '<a href="/problemset/submit/1068/">Submit</a>';

    it.each(['<input type="submit">', '<button type="submit">Go</button>'])(
        "clicks %s rather than following a link",
        (button) => {
            const clicked = vi.fn((event) => event.preventDefault());
            document.addEventListener("click", clicked, { once: true });
            const { event, navigate } = press(button + link);

            expect(clicked).toHaveBeenCalledOnce();
            expect(event.defaultPrevented).toBe(true);
            expect(navigate).not.toHaveBeenCalled();
        }
    );

    it("does nothing when the shortcut is switched off", () => {
        settings.set({ submitShortcut: false });
        const clicked = vi.fn();
        document.addEventListener("click", clicked, { once: true });
        const { event, navigate } = press('<input type="submit">' + link);

        expect(clicked).not.toHaveBeenCalled();
        expect(navigate).not.toHaveBeenCalled();
        expect(event.defaultPrevented).toBe(false);
    });

    it("opens the submit page when there is no button", () => {
        const { event, navigate } = press(link, { key: "Enter", metaKey: true });

        expect(navigate).toHaveBeenCalledWith("https://cses.fi/problemset/submit/1068/");
        expect(event.defaultPrevented).toBe(true);
    });

    it.each([
        ["Enter alone", link, { key: "Enter" }],
        ["another key", link, { key: "a", ctrlKey: true }],
        ["a page with nothing to submit", "<p></p>", undefined],
    ])("leaves %s alone", (_label, html, init) => {
        const { event, navigate } = press(html, init);

        expect(event.defaultPrevented).toBe(false);
        expect(navigate).not.toHaveBeenCalled();
    });
});

describe("problem navigation", () => {
    const setup = (html, pathname) => {
        usePage(html);
        const navigate = vi.fn();
        addProblemNavigation({ window: fakeWindow(pathname), document, navigate });
        return { navigate, buttons: () => Array.from(document.querySelectorAll("body > div > button")) };
    };

    it("navigates to the neighbours of the current problem", () => {
        const { navigate, buttons } = setup(taskPage({ id: 1083 }), "/problemset/task/1083");
        buttons().forEach((button) => button.click());

        expect(navigate.mock.calls).toEqual([
            ["https://cses.fi/problemset/task/1068"],
            ["https://cses.fi/problemset/task/1069"],
        ]);
    });

    it("reveals the buttons only while the pointer is within 200px", () => {
        setup(taskPage({ id: 1083 }), "/problemset/task/1083");
        const container = document.querySelector('button[title="Next Problem"]').parentElement;
        const moveTo = (clientX) => {
            document.dispatchEvent(new MouseEvent("mousemove", { clientX, clientY: 120 }));
            return [container.style.opacity, container.style.pointerEvents];
        };

        expect(moveTo(100)).toEqual(["0", "none"]);
        // Without layout the box has no size; give it one centred on (140, 120).
        container.getBoundingClientRect = () => ({ left: 100, top: 100, width: 80, height: 40 });
        expect(moveTo(339)).toEqual(["1", "auto"]);
        expect(moveTo(340)).toEqual(["0", "none"]);
    });

    it.each([
        ["there is no sidebar", taskPage({ withSidebar: false }), "/problemset/task/1083"],
        ["the problem is not listed", taskPage({ id: 4000 }), "/problemset/task/4000"],
        [
            "it is the only problem",
            '<div class="nav sidebar"><a href="/problemset/task/1">A</a></div>',
            "/problemset/task/1",
        ],
    ])("adds nothing when %s", (_label, html, pathname) => {
        const { buttons } = setup(html, pathname);

        expect(buttons()).toHaveLength(0);
    });
});
