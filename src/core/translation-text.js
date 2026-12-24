/**
 * Stand-in for a formula or code fragment that must survive translation.
 *
 * @param {number} index
 */
export const placeholderFor = (index) => ` MTH${index}XXX `;

/**
 * Splits translated text into plain text and references to protected fragments.
 * The translator may add spaces inside a placeholder or change its case.
 *
 * @param {string} translated
 * @returns {({ text: string } | { protectedIndex: number })[]}
 */
export const splitOnPlaceholders = (translated) =>
    translated
        .split(/MTH\s*(\d+)\s*XXX/gi)
        .map((part, position) => (position % 2 === 1 ? { protectedIndex: parseInt(part, 10) } : { text: part }));
