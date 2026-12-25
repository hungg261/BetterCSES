// CSES has no theme class. It switches by changing which of its two stylesheets is marked
// "alternate", both when the server renders a page dark and when the visitor uses the toggle.
export const DARK_MODE = ':root:has(#styles-dark:not([rel~="alternate"]))';

const STYLES = `
    .ext-container {
        margin: 0 0 1.2em;
        padding: 0;
        color: inherit;
    }
    .ext-summary {
        cursor: pointer;
        color: inherit;
        font-size: 1.17em;
        font-weight: bold;
        outline: none;
        margin: .6em 0;
    }
    .ext-dashboard-content { padding-top: 2px; }
    .ext-stats-line { margin: 0 0 8px; line-height: 1.6; }
    .ext-stat-solved { color: #198754; }
    .ext-stat-unsolved { color: #dc3545; }
    .ext-dashboard-settings {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px 18px;
        margin-top: 8px;
        padding-top: 7px;
        border-top: 1px solid gray;
    }
    .ext-setting-toggle { display: inline-flex; align-items: center; gap: 7px; cursor: pointer; }
    .ext-unsolved { margin: 7px 0; }
    .ext-unsolved > summary { cursor: pointer; color: #dc3545; }
    .ext-unsolved-list { columns: 2; column-gap: 32px; margin: 6px 0; padding-left: 24px; list-style: disc; }
    .ext-unsolved-list li { padding: 1px 0; break-inside: avoid; }
    .ext-unsolved-list a { color: #009; text-decoration: none; }
    .ext-unsolved-list a:hover { text-decoration: underline; }
    .ext-tag-browser { margin: 10px 0; }
    .ext-tag-browser > summary { cursor: pointer; }
    .ext-tag-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 8px 0; }
    .ext-tag-filter { display: flex; flex-wrap: wrap; gap: 4px 12px; }
    .ext-tag-option { display: inline-flex; align-items: center; gap: 4px; cursor: pointer; }
    .ext-tag-settings { margin: 8px 0 10px; padding: 6px 0; border-bottom: 1px solid gray; }
    .ext-tag-exclude { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; font-weight: bold; }
    .ext-tag-random { font: inherit; font-size: .82em; padding: .15em .6em; cursor: pointer; }
    .ext-tag-result-count { margin: 6px 0; font-size: .85em; }
    .ext-tag-results { margin-top: 8px; }
    .ext-tag-results .task { display: flex; }
    .ext-flat-container { margin-top: 10px; }
    .ext-flat-sort { max-width: 100%; margin: 0 0 10px; }
    .ext-badge { display: inline-block; font-size: .72em; background: #eaeaea; padding: 2px 6px; border-radius: 0; margin-left: 8px; color: #333; vertical-align: middle; }
    .ext-topic-stats { font-size: .8em; color: #666; margin: -4px 0 10px; font-weight: normal; }
    .ext-topic-sort { margin-left: 10px; font-size: .68em; font-weight: 500; vertical-align: middle; cursor: pointer; }
    .ext-toc-list { columns: 2; column-gap: 30px; margin: 10px 0 0; padding: 0; list-style: none; }
    .ext-toc-list li { margin: 2px 0; break-inside: avoid; }
    .ext-toc-list a { color: #009; text-decoration: none; }
    .ext-toc-list a:hover { background-color: #ebebeb; text-decoration: none; }
    .ext-quick-submit { margin-top: 32px; }
    .ext-quick-title { font-size: 1em; margin: 0 0 8px; }
    .ext-quick-code { display: block; box-sizing: border-box; width: 100%; height: 240px; min-height: 120px; resize: vertical; font-family: monospace; font-size: 14px; }
    .ext-quick-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; margin-top: 8px; }
    .ext-quick-status { margin-top: 8px; }
    .ext-quick-error { color: #dc3545; }
    .ext-pre-wrapper { background-color: #f8f9fa; border: 1px solid #d1d5db; border-radius: 6px; margin-bottom: 1.5em; }
    .ext-pre-header { display: flex; justify-content: space-between; align-items: center; padding: 6px 12px; background-color: #e5e7eb; border-top-left-radius: 5px; border-top-right-radius: 5px; border-bottom: 1px solid #d1d5db; font-family: sans-serif; font-size: 0.85em; font-weight: bold; color: #6b7280; }
    ${DARK_MODE} .ext-container { color: #e0e0e0; }
    ${DARK_MODE} .ext-summary { color: inherit; }
    ${DARK_MODE} .ext-stat-solved { color: #4ade80; }
    ${DARK_MODE} .ext-stat-unsolved { color: #f87171; }
    ${DARK_MODE} .ext-dashboard-settings { border-top-color: #777; }
    ${DARK_MODE} .ext-unsolved > summary,
    ${DARK_MODE} .ext-unsolved-list a { color: #ff8a8a; }
    ${DARK_MODE} .ext-tag-results a { color: #8ab4f8; }
    ${DARK_MODE} .ext-badge { background-color: #333; color: #ccc; }
    ${DARK_MODE} .ext-topic-stats { color: #aaa; }
    ${DARK_MODE} .ext-toc-list a { color: #8ab4f8; }
    ${DARK_MODE} .ext-toc-list a:hover { background-color: #333; }
    ${DARK_MODE} .ext-pre-wrapper { background-color: #1e1e1e; border-color: #444; }
    ${DARK_MODE} .ext-pre-header { background-color: #2d2d2d; border-bottom-color: #444; color: #aaa; }
    ${DARK_MODE} .ext-copy-link { color: #8ab4f8 !important; }
    ${DARK_MODE} .ext-quick-error { color: #ff8a8a; }
    ${DARK_MODE} .ext-quick-code { color-scheme: dark; }
    ${DARK_MODE} #translate-container select,
    ${DARK_MODE} .ext-topic-sort,
    ${DARK_MODE} .ext-flat-sort,
    ${DARK_MODE} .ext-quick-submit select,
    ${DARK_MODE} select#lang,
    ${DARK_MODE} select#option { color-scheme: dark; background-color: #303030; color: #fff; border: 1px solid gray; border-radius: 3px; }
    ${DARK_MODE} #translate-container select:disabled,
    ${DARK_MODE} .ext-quick-submit select:disabled,
    ${DARK_MODE} select#lang:disabled,
    ${DARK_MODE} select#option:disabled { background-color: #171717; color: rgba(255, 255, 255, 0.6); }
    ${DARK_MODE} form:has(#lang) input[type="file"]::file-selector-button { background-color: #303030; color: #fff; border: 1px solid gray; border-radius: 3px; }
    ${DARK_MODE} .ext-container input[type="checkbox"] { color-scheme: dark; }
    ${DARK_MODE} .ext-floating-button { background-color: #303030 !important; color: #fff !important; border-color: gray !important; }
    ${DARK_MODE} .ext-tag-pill { background-color: #303030 !important; color: #f783ac !important; border-color: #4d4d4d !important; }
    @media (max-width: 600px) {
        .ext-unsolved-list, .ext-toc-list { columns: 1; }
        .ext-topic-sort { display: block; margin: 7px 0 0; }
    }
`;

/** @param {Document} document */
export const injectStyles = (document) => {
    const style = document.createElement("style");
    style.textContent = STYLES;
    document.head.appendChild(style);
};
