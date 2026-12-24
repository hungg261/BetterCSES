import { SORT_OPTIONS } from "../../core/problem-sort.js";

/** @param {string} separator */
export const sortOptionsHtml = (separator) =>
    SORT_OPTIONS.map(({ value, label }) => `<option value="${value}">${label}</option>`).join(separator);
