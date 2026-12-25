// What Tab does in a box of source code.

const SPACES = "    ";

/**
 * Follows the code: Python refuses a file that mixes tabs and spaces.
 *
 * @param {string} code
 */
export const indentUnit = (code) => (/^\t/m.test(code) ? "\t" : SPACES);

/**
 * The edit Tab makes. With nothing selected the unit is typed at the caret. A selection is never
 * typed over: every line it touches moves to the right and stays selected.
 *
 * @param {string} code
 * @param {number} from start of the selection
 * @param {number} to end of the selection
 * @returns {{ start: number, end: number, text: string, selection: [number, number] }} put `text`
 *   in place of code.slice(start, end), then select `selection`
 */
export const indentation = (code, from, to) => {
    const unit = indentUnit(code);
    if (from === to) return { start: from, end: to, text: unit, selection: [from + unit.length, from + unit.length] };

    const start = from === 0 ? 0 : code.lastIndexOf("\n", from - 1) + 1;
    // A selection that ends right where a line begins does not touch that line.
    const nextBreak = code.indexOf("\n", code[to - 1] === "\n" ? to - 1 : to);
    const end = nextBreak === -1 ? code.length : nextBreak;
    // Empty lines stay empty.
    const text = code.slice(start, end).replace(/^(?=.)/gm, unit);

    return {
        start,
        end,
        text,
        selection: [from === start ? from : from + unit.length, to + text.length - (end - start)],
    };
};
