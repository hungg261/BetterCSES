// Loads the unpacked extension into an installed Chrome and drives it like a user would.
// The network is fully sandboxed: DNS resolution is disabled and every request is answered
// from fixtures, so nothing ever reaches cses.fi, GitHub or Google.
//
// EXT_DIR      extension directory to load (default: repository root)
// CHROME_PATH  browser executable (default: the usual install locations). Without a browser the
//              suite is skipped, but a CHROME_PATH that does not exist is an error.

import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { REMOTE_TAGS, REMOTE_TIPS, listPage, resultPage, serverSubmitPage, taskPage } from "../support/fixtures.js";
import { findLightSurfaces } from "../support/light-surfaces.js";
import { findLowContrastText } from "../support/low-contrast.js";
import { serializeDom } from "../support/serialize-dom.js";

const EXT_DIR = process.env.EXT_DIR
    ? resolve(process.env.EXT_DIR)
    : resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const { CHROME_PATH } = process.env;
if (CHROME_PATH && !existsSync(CHROME_PATH)) throw new Error(`CHROME_PATH does not exist: ${CHROME_PATH}`);

const CHROME = [
    CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
].find((path) => path && existsSync(path));

const CORS = { "Access-Control-Allow-Origin": "*" };
const json = (data) => ({ status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify(data) });
const html = (body) => ({ status: 200, contentType: "text/html; charset=utf-8", body });
const css = (body) => ({ status: 200, contentType: "text/css", body });

// Stand-ins for CSES's two themes, with just the declarations that reach what the extension adds.
const STYLESHEETS = {
    "/cses.css": "body{background:#fff;color:#000}textarea{resize:both}",
    "/cses-dark.css":
        "body{background:#181818;color:#fff}a:link{color:#5cafff}a:visited{color:#93c3f2}a:hover{color:#fff}" +
        'input[type="submit"],button{color:#fff;background:#303030}textarea{color:#fff;background:#181818;resize:both}',
};

function answer(url) {
    const { hostname, pathname, searchParams } = new URL(url);
    if (hostname === "raw.githubusercontent.com") {
        return json(pathname.endsWith("tags.json") ? REMOTE_TAGS : REMOTE_TIPS);
    }
    if (hostname === "translate.googleapis.com") {
        const text = searchParams.get("q");
        return json([[[`[vi] ${text}`, text]]]);
    }
    if (hostname !== "cses.fi") return null;
    if (pathname in STYLESHEETS) return css(STYLESHEETS[pathname]);

    const problem = pathname.match(/^\/problemset\/(task|submit)\/(\d+)/);
    if (problem?.[1] === "task") return html(taskPage({ id: Number(problem[2]) }));
    if (problem?.[1] === "submit") return html(serverSubmitPage({ id: Number(problem[2]) }));
    if (pathname === "/problemset/result/1000/") return html(resultPage({ actionBar: false }));
    if (pathname.startsWith("/problemset/result/")) return html(resultPage());
    if (pathname === "/problemset/") return html(listPage());
    // Like CSES, send an accepted upload on to its result.
    if (pathname === "/course/send.php") return { status: 302, headers: { location: "https://cses.fi/problemset/result/999/" } };
    return null;
}

describe.skipIf(!CHROME)("extension loaded in Chrome", () => {
    let browser;
    let profile;
    let extensionId;
    const openPages = [];

    beforeAll(async () => {
        profile = mkdtempSync(join(tmpdir(), "bettercses-e2e-"));
        browser = await puppeteer.launch({
            executablePath: CHROME,
            headless: true,
            pipe: true,
            enableExtensions: true,
            userDataDir: profile,
            args: ["--host-resolver-rules=MAP * ~NOTFOUND", "--no-first-run", "--no-default-browser-check"],
        });
        const extension = await browser.installExtension(EXT_DIR);
        extensionId = typeof extension === "string" ? extension : extension.id;
        await browser
            .defaultBrowserContext()
            .overridePermissions("https://cses.fi", ["clipboard-read", "clipboard-sanitized-write"]);
    });

    afterEach(async () => {
        await Promise.all(openPages.splice(0).map((page) => page.close()));
    });

    afterAll(async () => {
        await browser?.close();
        rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    });

    async function visit(url, existing) {
        const page = existing ?? (await browser.newPage());
        if (!existing) openPages.push(page);
        const session = { page, requests: [], dialogs: [], errors: [], posts: [] };

        await page.setRequestInterception(true);
        page.on("request", async (request) => {
            const target = request.url();
            if (target.startsWith("chrome-extension://")) return request.continue();
            if (target.endsWith("/favicon.ico")) return request.respond({ status: 404 });
            if (request.resourceType() !== "stylesheet") {
                session.requests.push(`${request.method()} ${target.replaceAll(extensionId, "<id>")}`);
            }
            // Only the extension's own uploads are read: asking Chrome for the body of a form that
            // carries a file never gets an answer.
            if (request.method() === "POST" && !request.isNavigationRequest()) {
                session.posts.push((await request.fetchPostData()) ?? "");
            }
            // Like a real server, take a moment over uploads. Otherwise the reply to a background
            // upload can cancel the form's own submission before it is sent, hiding a double upload.
            if (request.method() === "POST") await sleep(500);
            const response = answer(target);
            return response ? request.respond(response) : request.abort();
        });
        page.on("dialog", async (dialog) => {
            session.dialogs.push(dialog.message());
            await dialog.accept();
        });
        page.on("pageerror", (error) => session.errors.push(error.message));

        await page.goto(url, { waitUntil: "load" });
        return session;
    }

    const dom = (page, selector = "body") => page.evaluate(serializeDom, selector);
    const multipart = (body) => body.replace(/-+WebKitFormBoundary\w+/g, "--boundary").replace(/\r\n/g, "\n");
    const waitForText = (page, selector, text) =>
        page.waitForFunction((s, t) => document.querySelector(s)?.textContent === t, {}, selector, text);
    const clipboard = (page) => page.evaluate(() => navigator.clipboard.readText());
    const injectedStyles = (page) =>
        page.$$eval("head style", (styles) => styles.map((s) => s.textContent.replace(/\s+/g, " ").trim()));

    it("enhances the problem list: dashboard, sorting, flattening and tag browsing", async () => {
        const { page, requests, dialogs, errors } = await visit("https://cses.fi/problemset/");
        await page.waitForSelector(".ext-dashboard");
        expect(await dom(page)).toMatchSnapshot("initial");
        expect(await injectedStyles(page)).toMatchSnapshot("styles");
        expect(await page.$eval(".ext-unsolved-list", (el) => getComputedStyle(el).columnCount)).toBe("2");

        await page.select("#topic-1 select", "acRate");
        expect(await dom(page, "#topic-1 + .ext-topic-stats + .task-list")).toMatchSnapshot("topic by AC rate");

        await page.click(".ext-setting-toggle input");
        await page.select(".ext-flat-sort", "solvers");
        expect(await dom(page, ".content")).toMatchSnapshot("flattened by solvers");
        await page.click(".ext-setting-toggle input");

        await page.click(".ext-tag-browser > summary");
        await waitForText(page, ".ext-tag-result-count", "7 problems");
        await page.click('.ext-tag-option input[value="math"]');
        await page.click(".ext-tag-exclude input");
        expect(await dom(page, ".ext-tag-browser")).toMatchSnapshot("math, solved excluded");
        // Taken before leaving the page: the next page makes its own requests at its own pace.
        expect(requests).toMatchSnapshot("requests");

        await Promise.all([page.waitForNavigation(), page.click(".ext-tag-controls button:nth-of-type(2)")]);
        expect(page.url()).toBe("https://cses.fi/problemset/task/1083");
        expect(dialogs).toEqual(["Randomly selected: [1083] Missing Number\n\nOpen this problem?"]);
        expect(errors).toEqual([]);
    });

    it("opens a table-of-contents address at its topic, with the dashboard", async () => {
        const page = await browser.newPage();
        openPages.push(page);
        // Short enough for the linked topic to start below the fold.
        await page.setViewport({ width: 800, height: 150 });
        const { errors } = await visit("https://cses.fi/problemset/#topic-2", page);
        await page.waitForSelector(".ext-dashboard");

        await page.waitForFunction(() => {
            const { top } = document.getElementById("topic-2").getBoundingClientRect();
            return window.scrollY > 0 && top > -1 && top < window.innerHeight;
        });
        expect(errors).toEqual([]);
    });

    it("enhances a task page: samples, tags, tips and translation", async () => {
        const { page, requests, errors } = await visit("https://cses.fi/problemset/task/1083");
        await page.waitForFunction(() => document.querySelectorAll(".nav.sidebar details").length === 2);
        await page.waitForSelector(".ext-quick-submit");
        expect(await dom(page)).toMatchSnapshot("initial");

        await page.click(".ext-pre-header button");
        await waitForText(page, ".ext-pre-header button", "Copied!");
        expect(await clipboard(page)).toMatchSnapshot("clipboard");

        await page.select("#translate-container select", "vi");
        await page.waitForFunction(() => !document.querySelector("#translate-container select").disabled);
        expect(await dom(page, ".content")).toMatchSnapshot("translated");
        // The submit page is asked for alongside the tags, so the two arrive in either order.
        const forForm = (request) => request === "GET https://cses.fi/problemset/submit/1083/";
        expect(requests.filter(forForm)).toHaveLength(1);
        expect(requests.filter((request) => !forForm(request))).toMatchSnapshot("requests");
        expect(errors).toEqual([]);
    });

    it("navigates between problems, returns to the top and opens the submit page", async () => {
        const { page, errors } = await visit("https://cses.fi/problemset/task/1083");
        await page.waitForSelector('button[title="Next Problem"]');

        await page.evaluate(() => {
            document.body.style.minHeight = "3000px";
            window.scrollTo(0, 800);
        });
        await page.waitForFunction(() => document.querySelector('button[title="Back to Top"]').style.opacity === "1");
        await page.click('button[title="Back to Top"]');
        await page.waitForFunction(() => window.scrollY === 0);

        const next = await page.$('button[title="Next Problem"]');
        const box = await next.boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.waitForFunction(
            () => document.querySelector('button[title="Next Problem"]').parentElement.style.opacity === "1"
        );
        await Promise.all([page.waitForNavigation(), next.click()]);
        expect(page.url()).toBe("https://cses.fi/problemset/task/1069");

        await page.waitForSelector('button[title="Previous Problem"]');
        await page.keyboard.down("Control");
        await Promise.all([page.waitForNavigation(), page.keyboard.press("Enter")]);
        await page.keyboard.up("Control");
        expect(page.url()).toBe("https://cses.fi/problemset/submit/1069/");
        expect(errors).toEqual([]);
    });

    it("remembers the chosen language and uploads pasted code", async () => {
        const { page, posts, errors } = await visit("https://cses.fi/problemset/submit/1083/");
        await page.waitForSelector("#code");
        expect(await dom(page, "form")).toMatchSnapshot("form");

        await page.select("#lang", "Python3");
        await page.select("#option", "CPython3");
        await page.reload({ waitUntil: "load" });
        await page.waitForFunction(
            () => document.querySelector("#lang").value === "Python3" && document.querySelector("#option").value === "CPython3"
        );

        await page.type("#code", "print(1)");
        await Promise.all([page.waitForNavigation(), page.click("input[type='submit']")]);
        expect(page.url()).toBe("https://cses.fi/problemset/result/999/");
        expect(multipart(posts[0])).toMatchSnapshot("multipart body");
        expect(errors).toEqual([]);
    });

    it("submits a chosen file exactly once", async () => {
        const solution = join(profile, "solution.py");
        writeFileSync(solution, "print(1)\n");
        const { page, requests, errors } = await visit("https://cses.fi/problemset/submit/1083/");
        await page.waitForSelector("#code");

        await (await page.$("input[type='file']")).uploadFile(solution);
        await Promise.all([page.waitForNavigation(), page.click("input[type='submit']")]);

        expect(requests.filter((request) => request.startsWith("POST"))).toEqual(["POST https://cses.fi/course/send.php"]);
        expect(errors).toEqual([]);
    });

    const valueOf = (page, selector) => page.$eval(selector, (element) => element.value);

    it("shares the language and option between the submit page and the task page", async () => {
        const submit = await visit("https://cses.fi/problemset/submit/1083/");
        await submit.page.waitForSelector("#code");
        // The page applies what earlier tests stored in two steps of 300 ms, over anything chosen before.
        await sleep(1500);
        await submit.page.select("#lang", "Rust");
        await submit.page.select("#option", "2018");

        const task = await visit("https://cses.fi/problemset/task/1083");
        await task.page.waitForSelector(".ext-quick-submit");
        expect(await valueOf(task.page, ".ext-quick-language")).toBe("Rust");
        expect(await valueOf(task.page, ".ext-quick-option")).toBe("2018");

        await task.page.select(".ext-quick-language", "C++");
        await task.page.select(".ext-quick-option", "C++17");
        // A tab in the background is not painted, which is what waitForFunction waits on.
        await submit.page.bringToFront();
        await submit.page.reload({ waitUntil: "load" });
        await submit.page.waitForFunction(
            () => document.querySelector("#lang").value === "C++" && document.querySelector("#option").value === "C++17"
        );
        expect([...submit.errors, ...task.errors]).toEqual([]);
    });

    it("submits from the task page with the keyboard", async () => {
        const { page, requests, posts, errors } = await visit("https://cses.fi/problemset/task/1069");
        await page.waitForSelector(".ext-quick-submit");
        expect(await page.evaluate(() => document.activeElement.localName)).toBe("body");
        expect(
            await page.$eval(".ext-quick-code", (box) => [getComputedStyle(box).resize, getComputedStyle(box).height])
        ).toEqual(["vertical", "240px"]);

        await page.keyboard.down("Alt");
        await page.keyboard.press("q");
        await page.keyboard.up("Alt");
        await page.waitForFunction(() => document.activeElement?.className === "ext-quick-code");
        await page.waitForFunction(() => {
            const { top, bottom } = document.querySelector(".ext-quick-submit").getBoundingClientRect();
            return top >= -1 && bottom <= window.innerHeight + 1;
        });

        await page.select(".ext-quick-language", "C++");
        await page.select(".ext-quick-option", "C++17");
        await page.focus(".ext-quick-code");

        // Tab goes through the browser's own editing, so it can be undone.
        await page.$eval(".ext-quick-code", (box) => (box.value = ""));
        await page.keyboard.press("Tab");
        expect(await valueOf(page, ".ext-quick-code")).toBe("    ");
        await page.evaluate(() => document.execCommand("undo"));
        expect(await valueOf(page, ".ext-quick-code")).toBe("");
        await page.keyboard.press("Tab");
        await page.keyboard.type("return 0;");

        // Shift+Tab is the way out.
        await page.keyboard.down("Shift");
        await page.keyboard.press("Tab");
        await page.keyboard.up("Shift");
        expect(await page.evaluate(() => document.activeElement.className)).not.toBe("ext-quick-code");

        await page.reload({ waitUntil: "load" });
        await page.waitForSelector(".ext-quick-submit");
        expect(await valueOf(page, ".ext-quick-code")).toBe("    return 0;");

        await page.focus(".ext-quick-code");
        await page.keyboard.down("Control");
        await Promise.all([page.waitForNavigation(), page.keyboard.press("Enter")]);
        await page.keyboard.up("Control");

        expect(page.url()).toBe("https://cses.fi/problemset/result/999/");
        expect(requests.filter((request) => request.startsWith("POST"))).toEqual(["POST https://cses.fi/course/send.php"]);
        expect(multipart(posts[0])).toMatchSnapshot("upload from the task page");
        expect(errors).toEqual([]);
    });

    it("copies a submission from a result page", async () => {
        const { page, errors } = await visit("https://cses.fi/problemset/result/999/");
        await page.waitForSelector(".content .nav li:last-child a");
        expect(await dom(page, ".content")).toMatchSnapshot("result");

        await page.click(".content .nav li:last-child");
        await waitForText(page, ".content .nav li:last-child a", "Copied! :)");
        expect(await clipboard(page)).toMatchSnapshot("clipboard");
        expect(errors).toEqual([]);
    });

    /** Flips the stylesheets the way CSES's own theme toggle does. */
    const switchTheme = async (page, theme) => {
        const [on, off] = theme === "dark" ? ["styles-dark", "styles"] : ["styles", "styles-dark"];
        await page.evaluate(
            (enabled, disabled) => {
                document.getElementById(enabled).setAttribute("rel", "stylesheet");
                document.getElementById(disabled).setAttribute("rel", "stylesheet alternate");
            },
            on,
            off
        );
        const background = theme === "dark" ? "rgb(24, 24, 24)" : "rgb(255, 255, 255)";
        await page.waitForFunction((c) => getComputedStyle(document.body).backgroundColor === c, {}, background);
    };

    it.each([
        ["the problem list", "https://cses.fi/problemset/", ".ext-dashboard", ".ext-toc-list a"],
        ["a task page", "https://cses.fi/problemset/task/1083", "body:has(.ext-quick-submit) .nav.sidebar details li", null],
        ["a result page", "https://cses.fi/problemset/result/1000/", ".ext-copy-link", ".ext-copy-link"],
        ["the submit page", "https://cses.fi/problemset/submit/1083/", "#code", null],
    ])("keeps its own text readable on %s when the theme changes", async (_name, url, ready, hovered) => {
        const { page } = await visit(url);
        await page.waitForSelector(ready);
        if (await page.$(".ext-tag-browser")) {
            await page.click(".ext-tag-browser > summary");
            await page.waitForSelector(".ext-tag-option");
        }
        await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
        const unreadable = async () => {
            const found = await page.evaluate(findLowContrastText);
            if (hovered) {
                await page.hover(hovered);
                found.push(...(await page.evaluate(findLowContrastText)));
            }
            return found;
        };

        // Opened last: a press anywhere else closes it.
        await page.click(".ext-settings-button");
        await page.waitForSelector(".ext-settings:not([hidden])");

        expect(await unreadable()).toEqual([]);
        await switchTheme(page, "dark");
        expect(await unreadable()).toEqual([]);
        expect(await page.evaluate(findLightSurfaces)).toEqual([]);
        await switchTheme(page, "light");
        expect(await unreadable()).toEqual([]);
    });

    /** The browser profile is shared by the tests, so settings must not outlive the one that made them. */
    const forgetSettings = async () => {
        const popup = await browser.newPage();
        await popup.goto(`chrome-extension://${extensionId}/popup.html`);
        await popup.evaluate(() => chrome.storage.local.remove("settings"));
        await popup.close();
    };
    const altComma = async (page) => {
        await page.keyboard.down("Alt");
        await page.keyboard.press(",");
        await page.keyboard.up("Alt");
    };
    const displayed = (page, selector) =>
        page.$$eval(selector, (elements) => elements.filter((el) => getComputedStyle(el).display !== "none").length);

    it("applies the settings at once and keeps them for the next page", async () => {
        try {
            const { page, requests, errors } = await visit("https://cses.fi/problemset/task/1083");
            await page.waitForSelector(".ext-quick-submit");
            await page.waitForFunction(() => document.querySelectorAll(".nav.sidebar details").length === 2);
            const parts = ".ext-quick-submit, .ext-tags, .ext-tips, #translate-container, .ext-problem-navigation";
            expect(await displayed(page, parts)).toBe(5);

            await altComma(page);
            await page.waitForSelector(".ext-settings:not([hidden])");
            for (const key of ["quickSubmit", "tags", "tips", "translation", "problemNavigation"]) {
                await page.click(`[data-setting="${key}"]`);
            }
            expect(await displayed(page, parts)).toBe(0);
            await page.keyboard.press("Escape");
            expect(await displayed(page, ".ext-settings")).toBe(0);

            const before = requests.length;
            await page.reload({ waitUntil: "load" });
            await page.waitForFunction(() => document.querySelectorAll(".nav.sidebar details").length === 2);
            expect(await displayed(page, parts)).toBe(0);
            expect(await page.$(".ext-quick-submit")).toBeNull();
            expect(requests.slice(before).filter((request) => request.includes("/submit/"))).toEqual([]);

            await page.click(".ext-settings-button");
            await page.waitForSelector(".ext-settings:not([hidden])");
            await page.click(".ext-settings-reset");
            await page.waitForSelector(".ext-quick-submit");
            expect(await displayed(page, parts)).toBe(5);
            expect(errors).toEqual([]);
        } finally {
            await forgetSettings();
        }
    });

    it("translates every task once a language is chosen, until the original is asked for", async () => {
        try {
            const { page, errors } = await visit("https://cses.fi/problemset/task/1083");
            const translated = () =>
                page.waitForFunction(() => {
                    const select = document.querySelector("#translate-container select");
                    return select && !select.disabled && select.value === "vi" &&
                        document.querySelector(".content .md p").textContent.includes("[vi]");
                });
            await page.waitForSelector(".ext-settings-button");
            await page.click(".ext-settings-button");
            await page.select('[data-setting="translateTo"]', "vi");
            await translated();

            await page.goto("https://cses.fi/problemset/task/1069", { waitUntil: "load" });
            await translated();

            await Promise.all([page.waitForNavigation(), page.select("#translate-container select", "en")]);
            await page.waitForSelector("#translate-container select");
            await sleep(500);
            expect(await valueOf(page, "#translate-container select")).toBe("en");
            expect(await page.$eval(".content .md", (statement) => statement.textContent)).not.toContain("[vi]");

            await page.reload({ waitUntil: "load" });
            await translated();
            expect(errors).toEqual([]);
        } finally {
            await forgetSettings();
        }
    });

    it("keeps the problem list the way it was left", async () => {
        try {
            const { page, errors } = await visit("https://cses.fi/problemset/");
            await page.waitForSelector(".ext-dashboard");
            await page.click(".ext-setting-toggle input");
            await page.select(".ext-flat-sort", "solvers");

            await page.reload({ waitUntil: "load" });
            await page.waitForSelector(".ext-dashboard");
            expect(await page.$eval(".ext-setting-toggle input", (box) => box.checked)).toBe(true);
            expect(await valueOf(page, ".ext-flat-sort")).toBe("solvers");
            expect(await displayed(page, ".ext-flat-container")).toBe(1);
            expect(errors).toEqual([]);
        } finally {
            await forgetSettings();
        }
    });

    it("opens a problem from the popup", async () => {
        const popup = await browser.newPage();
        openPages.push(popup);
        const errors = [];
        popup.on("pageerror", (error) => errors.push(error.message));
        await popup.goto(`chrome-extension://${extensionId}/popup.html`);
        // The browser applies autofocus some time after load.
        await popup.waitForFunction(() => document.activeElement?.id === "problemInput");
        expect(await dom(popup)).toMatchSnapshot("popup");

        await popup.type("#problemInput", "1068");
        await popup.keyboard.press("Enter");
        const target = await browser.waitForTarget((t) => t.url() === "https://cses.fi/problemset/task/1068");
        openPages.push(await target.page());
        expect(errors).toEqual([]);
    });
});
