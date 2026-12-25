import { getRoutes } from "../core/routes.js";
import { addBackToTopButton } from "../features/back-to-top.js";
import { addCodeInput, handleSubmitButton } from "../features/code-submission.js";
import { addCopySubmissionButton } from "../features/copy-code.js";
import { rememberLanguageSelection, restoreLanguageSelection } from "../features/language-cache.js";
import { addTagsSection, addTipsSection } from "../features/metadata-sections.js";
import { enhanceProblemList } from "../features/problem-list/index.js";
import { addProblemNavigation } from "../features/problem-navigation.js";
import { addQuickSubmit } from "../features/quick-submit/index.js";
import { formatSampleBlocks } from "../features/sample-blocks.js";
import { addSettingsMenu } from "../features/settings-menu/index.js";
import { addSubmitHotkey } from "../features/submit-hotkey.js";
import { addTranslationSection } from "../features/translation/index.js";
import { reflectSettings } from "../ui/settings-classes.js";
import { injectStyles } from "../ui/styles.js";

/**
 * Runs one feature so that its failure cannot stop the others.
 *
 * @param {string} name
 * @param {() => unknown} feature
 */
const runFeature = async (name, feature) => {
    try {
        await feature();
    } catch (error) {
        console.error(`BetterCSES: ${name} failed`, error);
    }
};

/**
 * Starts a feature that costs something as soon as its setting is on: now, or when it is turned on.
 *
 * @param {import("../types").SettingsStore} settings
 * @param {"quickSubmit"} key
 * @param {() => unknown} start
 */
const onceEnabled = (settings, key, start) => {
    if (settings.get()[key]) {
        start();
        return;
    }
    const unsubscribe = settings.subscribe((next) => {
        if (!next[key]) return;
        unsubscribe();
        start();
    });
};

/**
 * Starts the features that belong to the current page.
 *
 * @param {import("../types").Services} services
 */
export const bootstrap = async (services) => {
    const routes = getRoutes(services.url);
    const { document, settings } = services;

    runFeature("styles", () => injectStyles(document));
    // The features below follow the settings. If they cannot be read, the defaults apply.
    await runFeature("settings", () => settings.load());
    runFeature("hidden features", () => {
        reflectSettings(document, settings.get());
        settings.subscribe((next) => reflectSettings(document, next));
    });
    runFeature("settings menu", () => addSettingsMenu(services));
    runFeature("back to top", () => addBackToTopButton(services));
    runFeature("submit hotkey", () => addSubmitHotkey(services));
    runFeature("problem navigation", () => addProblemNavigation(services));

    if (routes.submit) {
        runFeature("restore language", () => restoreLanguageSelection(services));
        runFeature("remember language", () => rememberLanguageSelection(services));
        runFeature("code input", () => addCodeInput(services));
        runFeature("submit button", () => handleSubmitButton(services));
    }
    if (routes.problem) {
        if (routes.task) {
            runFeature("sample blocks", () => formatSampleBlocks(services));
            onceEnabled(settings, "quickSubmit", () => runFeature("quick submit", () => addQuickSubmit(services)));
        }
        runFeature("translation", () => addTranslationSection(services, { automatic: routes.task }));
        // Tips wait for tags so that they always end up below them.
        runFeature("tags", () => addTagsSection(services)).then(() =>
            runFeature("tips", () => addTipsSection(services))
        );
    }
    if (routes.problemList) runFeature("problem list", () => enhanceProblemList(services));
    if (routes.sharedCode) runFeature("copy code", () => addCopySubmissionButton(services));
};
