import { summarizeProblems } from "../../core/problem-stats.js";
import { queryElement } from "../../ui/dom.js";
import { createDashboard } from "./dashboard.js";
import { createFlatList, createFlattenSetting, createListSwitch } from "./flat-list.js";
import { parseProblemList } from "./parse-list.js";
import { createTagBrowser } from "./tag-browser.js";
import { createTableOfContents, scrollToLinkedTopic } from "./toc.js";
import { decorateTopic, hideGeneralSections } from "./topic-headings.js";

/**
 * Keeps the dashboard and the list as the settings say, and remembers what is chosen in them.
 *
 * @param {import("../../types").SettingsStore} settings
 * @param {object} view
 * @param {HTMLDetailsElement} view.dashboard
 * @param {HTMLInputElement} view.checkbox
 * @param {ReturnType<typeof createFlatList>} view.flatList
 * @param {(flat: boolean) => void} view.showFlat
 */
const followSettings = (settings, { dashboard, checkbox, flatList, showFlat }) => {
    // How the page looks as built. Only a change from what was last applied touches the page, so
    // that the dashboard the visitor opened or closed by hand is left alone.
    let flat = false;
    let openByDefault = true;

    /** @param {Readonly<import("../../types").Settings>} next */
    const follow = (next) => {
        flatList.sortBy(next.flatSort);
        checkbox.checked = next.flatList;
        const flattening = next.flatList && !flat;
        if (next.flatList !== flat) {
            flat = next.flatList;
            showFlat(flat);
        }
        if (next.dashboardOpen !== openByDefault) {
            openByDefault = next.dashboardOpen;
            dashboard.open = openByDefault || flat;
        }
        // The flat list is inside the dashboard, which has to be open for it to be seen.
        if (flattening) dashboard.open = true;
    };

    checkbox.addEventListener("change", () => settings.set({ flatList: checkbox.checked }));
    settings.subscribe(follow);
    follow(settings.get());
};

/**
 * Topic statistics and sorting, plus the dashboard and table of contents above the list.
 *
 * @param {Pick<import("../../types").Services,
 *     "window" | "document" | "metadata" | "confirm" | "navigate" | "random" | "settings">} deps
 */
export const enhanceProblemList = (deps) => {
    const { document, settings } = deps;
    const { headingCount, topics, generalHeadings } = parseProblemList(document);
    if (headingCount === 0) return;
    hideGeneralSections(generalHeadings);
    topics.forEach((topic) => decorateTopic(document, topic));

    const content = queryElement(document, ".content");
    if (!content) return;

    const problems = topics.flatMap((topic) => topic.problems);
    const tagBrowser = createTagBrowser(deps, problems);
    const { container: flattenSetting, checkbox } = createFlattenSetting(document);
    const flatList = createFlatList(document, problems, (flatSort) => settings.set({ flatSort }));
    const dashboard = createDashboard(document, {
        summary: summarizeProblems(problems),
        sections: [tagBrowser, flattenSetting, flatList.container],
    });
    const tableOfContents = createTableOfContents(document);

    const firstHeading = content.querySelector("h2");
    if (firstHeading) {
        content.insertBefore(dashboard, firstHeading);
        content.insertBefore(tableOfContents, firstHeading);
    }
    const showFlat = createListSwitch({ document, dashboard, tableOfContents, flatList });
    followSettings(settings, { dashboard, checkbox, flatList, showFlat });
    scrollToLinkedTopic(deps);
};
