import { summarizeProblems } from "../../core/problem-stats.js";
import { queryElement } from "../../ui/dom.js";
import { createDashboard } from "./dashboard.js";
import { bindFlattenToggle, createFlatList, createFlattenSetting } from "./flat-list.js";
import { parseProblemList } from "./parse-list.js";
import { createTagBrowser } from "./tag-browser.js";
import { createTableOfContents, scrollToLinkedTopic } from "./toc.js";
import { decorateTopic, hideGeneralSections } from "./topic-headings.js";

/**
 * Topic statistics and sorting, plus the dashboard and table of contents above the list.
 *
 * @param {Pick<import("../../types").Services, "window" | "document" | "metadata" | "confirm" | "navigate" | "random">} deps
 */
export const enhanceProblemList = (deps) => {
    const { document } = deps;
    const { headingCount, topics, generalHeadings } = parseProblemList(document);
    if (headingCount === 0) return;
    hideGeneralSections(generalHeadings);
    topics.forEach((topic) => decorateTopic(document, topic));

    const content = queryElement(document, ".content");
    if (!content) return;

    const problems = topics.flatMap((topic) => topic.problems);
    const tagBrowser = createTagBrowser(deps, problems);
    const { settings, checkbox } = createFlattenSetting(document);
    const flatList = createFlatList(document, problems);
    const dashboard = createDashboard(document, {
        summary: summarizeProblems(problems),
        sections: [tagBrowser, settings, flatList.container],
    });
    const tableOfContents = createTableOfContents(document);

    const firstHeading = content.querySelector("h2");
    if (firstHeading) {
        content.insertBefore(dashboard, firstHeading);
        content.insertBefore(tableOfContents, firstHeading);
    }
    bindFlattenToggle({ document, checkbox, dashboard, tableOfContents, flatList });
    scrollToLinkedTopic(deps);
};
