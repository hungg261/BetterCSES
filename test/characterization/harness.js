// Black-box harness: evaluates a shipped extension script (js/main.js or js/popup.js) inside a
// fresh JSDOM window and records everything it does to the outside world.
// It knows nothing about how the script is structured, so it runs unchanged against the
// original script and against the bundle built from src/.
// Set EXT_DIR to point it at another copy of the extension.

import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM, VirtualConsole } from "jsdom";
import { LOCAL_TAGS, LOCAL_TIPS, REMOTE_TAGS, REMOTE_TIPS, serverSubmitPage } from "../support/fixtures.js";
import { serializeDom } from "../support/serialize-dom.js";

const EXT_DIR = process.env.EXT_DIR
    ? resolve(process.env.EXT_DIR)
    : resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const REMOTE_BASE = "https://raw.githubusercontent.com/hungg261/BetterCSES/refs/heads/master/database/";
const LOCAL_BASE = "chrome-extension://test-id/database/";

const settle = async () => {
    for (let i = 0; i < 10; i++) await new Promise((done) => setImmediate(done));
};

const createClock = () => {
    let now = 0;
    let nextId = 1;
    const timers = new Map();
    return {
        setTimeout(callback, delay = 0) {
            const id = nextId++;
            timers.set(id, { at: now + delay, callback });
            return id;
        },
        clearTimeout(id) {
            timers.delete(id);
        },
        async advance(ms) {
            const end = now + ms;
            for (;;) {
                await settle();
                const due = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
                if (!due) break;
                timers.delete(due[0]);
                now = due[1].at;
                due[1].callback();
            }
            now = end;
            await settle();
        },
    };
};

const jsonResponse = (data) => ({ ok: true, json: async () => structuredClone(data) });

/** Default network: every endpoint the extension knows about answers successfully. */
const defaultResponse = (url) => {
    if (url === `${REMOTE_BASE}tags.json`) return jsonResponse(REMOTE_TAGS);
    if (url === `${REMOTE_BASE}tips.json`) return jsonResponse(REMOTE_TIPS);
    if (url === `${LOCAL_BASE}tags.json`) return jsonResponse(LOCAL_TAGS);
    if (url === `${LOCAL_BASE}tips.json`) return jsonResponse(LOCAL_TIPS);
    if (url.startsWith("https://translate.googleapis.com/")) {
        const text = new URL(url).searchParams.get("q");
        return jsonResponse([[[`[vi] ${text}`, text]]]);
    }
    if (url === "/course/send.php") return { ok: true, url: "https://cses.fi/problemset/result/999/" };
    const submitPage = url.match(/^\/problemset\/submit\/(\d+)\/$/);
    if (submitPage) return { ok: true, text: async () => serverSubmitPage({ id: Number(submitPage[1]) }) };
    return Promise.reject(new TypeError(`Unexpected request: ${url}`));
};

/**
 * @param {object} options
 * @param {string} options.url page URL
 * @param {string} options.html page markup
 * @param {string} [options.script] script to evaluate, relative to the extension root
 * @param {(url: string, init: any) => any} [options.network] return undefined to use the default response
 * @param {Record<string, unknown>} [options.storage] initial chrome.storage.local content
 * @param {boolean} [options.confirmAnswer]
 * @param {() => number} [options.random]
 */
export async function openPage({
    url,
    html,
    script = "js/main.js",
    network,
    storage = {},
    confirmAnswer = true,
    random = () => 0,
}) {
    const log = [];
    const virtualConsole = new VirtualConsole();
    virtualConsole.on("error", (...args) => log.push(["console.error", args.map(String).join(" ")]));
    virtualConsole.on("jsdomError", (error) => log.push(["jsdomError", error.message]));

    const dom = new JSDOM(html, { url, runScripts: "outside-only", pretendToBeVisual: true, virtualConsole });
    const { window } = dom;
    const { document } = window;
    if (document.readyState !== "complete") {
        await new Promise((done) => window.addEventListener("load", done));
    }

    // jsdom has no layout engine and therefore no innerText.
    Object.defineProperty(window.HTMLElement.prototype, "innerText", {
        configurable: true,
        get() {
            return this.textContent;
        },
        set(value) {
            this.textContent = value;
        },
    });

    // Nor does it keep a navigation timeline.
    window.performance.getEntriesByType = () => [];

    // Nor does it scroll: record where the page would have gone.
    window.HTMLElement.prototype.scrollIntoView = function () {
        log.push(["scrollIntoView", this.id]);
    };

    const clock = createClock();
    window.setTimeout = clock.setTimeout;
    window.clearTimeout = clock.clearTimeout;

    window.fetch = async (requestUrl, init = {}) => {
        const entry = ["fetch", requestUrl];
        if (init.method) {
            const fields = [];
            for (const [name, value] of init.body.entries()) {
                fields.push([name, typeof value === "string" ? value : await describeFile(window, value)]);
            }
            entry.push(init.method, fields);
        }
        log.push(entry);
        const custom = network?.(requestUrl, init);
        return custom === undefined ? defaultResponse(requestUrl) : custom;
    };

    const stored = { ...storage };
    window.chrome = {
        runtime: { getURL: (path) => `chrome-extension://test-id/${path}` },
        storage: {
            local: {
                get: async (keys) => Object.fromEntries(keys.filter((k) => k in stored).map((k) => [k, stored[k]])),
                set: async (values) => {
                    log.push(["storage.set", { ...values }]);
                    Object.assign(stored, values);
                },
            },
        },
    };
    Object.defineProperty(window.navigator, "clipboard", {
        value: { writeText: async (text) => log.push(["clipboard", text]) },
    });
    window.confirm = (message) => {
        log.push(["confirm", message]);
        return confirmAnswer;
    };
    window.scrollTo = (options) => log.push(["scrollTo", { ...options }]);
    window.open = (target, name) => log.push(["open", target, name]);
    window.Math.random = random;

    let scrollY = 0;
    Object.defineProperty(window, "scrollY", { configurable: true, get: () => scrollY });

    // window.location is unforgeable in jsdom, so navigation is observed through stand-ins.
    const realLocation = window.location;
    const navigate = (target) => log.push(["navigate", String(target)]);
    const location = {
        get href() {
            return realLocation.href;
        },
        set href(value) {
            navigate(value);
        },
        get pathname() {
            return realLocation.pathname;
        },
        get hash() {
            return realLocation.hash;
        },
        assign: navigate,
        reload: () => log.push(["reload"]),
    };
    const windowProxy = new Proxy(window, {
        get(target, key) {
            if (key === "location") return location;
            const value = Reflect.get(target, key, target);
            const isConstructor = typeof key === "string" && /^[A-Z]/.test(key);
            return typeof value === "function" && !isConstructor ? value.bind(target) : value;
        },
        set: (target, key, value) => Reflect.set(target, key, value, target),
    });

    const source = readFileSync(resolve(EXT_DIR, script), "utf8");
    window.eval(`(function (window, location) {\n${source}\n})`)(windowProxy, location);
    await settle();

    const $ = (selector) => {
        const element = document.querySelector(selector);
        if (!element) throw new Error(`No element matches ${selector}`);
        return element;
    };
    const resolveTarget = (target) => (typeof target === "string" ? $(target) : target);

    return {
        window,
        document,
        log,
        stored,
        $,
        $$: (selector) => Array.from(document.querySelectorAll(selector)),
        advance: clock.advance,
        settle,
        dom: (target = "body") => serializeDom(resolveTarget(target)),
        styles: () => Array.from(document.head.querySelectorAll("style"), (s) => s.textContent.replace(/\s+/g, " ").trim()),
        async click(target) {
            resolveTarget(target).click();
            await settle();
        },
        async change(target, value) {
            const element = resolveTarget(target);
            element.value = value;
            element.dispatchEvent(new window.Event("change", { bubbles: true }));
            await settle();
        },
        async open(target) {
            resolveTarget(target).open = true;
            await settle();
        },
        async keydown(init) {
            const event = new window.KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
            window.dispatchEvent(event);
            await settle();
            return event;
        },
        async mouseMove(clientX, clientY) {
            document.dispatchEvent(new window.MouseEvent("mousemove", { bubbles: true, clientX, clientY }));
            await settle();
        },
        async scrollPage(y) {
            scrollY = y;
            window.dispatchEvent(new window.Event("scroll"));
            await settle();
        },
    };
}

function describeFile(window, file) {
    return new Promise((done) => {
        const reader = new window.FileReader();
        reader.onload = () => done({ name: file.name, type: file.type, text: reader.result });
        reader.readAsText(file);
    });
}
