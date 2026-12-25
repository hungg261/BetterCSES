// Composition root: the one place where browser and extension APIs are wired to the features.

import { createSettingsStore } from "../core/settings-store.js";
import { createDraftRepository } from "../data/draft-repository.js";
import { createOriginalViewRepository } from "../data/original-view-repository.js";
import { createPreferencesRepository } from "../data/preferences-repository.js";
import { createProblemMetadataRepository } from "../data/problem-metadata-repository.js";
import { createSettingsRepository } from "../data/settings-repository.js";
import { createSubmissionClient } from "../data/submission-client.js";
import { createTranslationClient } from "../data/translation-client.js";

/**
 * @param {Window} window
 * @returns {import("../types").Services}
 */
export const createServices = (window) => {
    const extension = typeof browser === "undefined" ? chrome : browser;
    /** @type {import("../types").FetchLike} */
    const request = (url, init) => fetch(url, init);

    return {
        window,
        document: window.document,
        url: window.location.href,
        pathname: window.location.pathname,
        navigate: (url) => window.location.assign(url),
        reload: () => window.location.reload(),
        confirm: (message) => window.confirm(message),
        copyText: (text) => navigator.clipboard.writeText(text),
        random: () => Math.random(),
        metadata: createProblemMetadataRepository({
            fetch: request,
            getLocalUrl: (path) => extension.runtime.getURL(path),
        }),
        preferences: createPreferencesRepository(chrome.storage.local),
        drafts: createDraftRepository(() => window.sessionStorage),
        settings: createSettingsStore(createSettingsRepository(chrome.storage.local)),
        originalView: createOriginalViewRepository(() => window.sessionStorage),
        translator: createTranslationClient({ fetch: request }),
        submissions: createSubmissionClient({
            fetch: request,
            parseHtml: (html) => new DOMParser().parseFromString(html, "text/html"),
        }),
    };
};
