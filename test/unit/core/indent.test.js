import { describe, expect, it } from "vitest";
import { indentUnit, indentation } from "../../../src/core/indent.js";

/** Applies what Tab does and reports the new code and what is selected in it. */
const tab = (code, from, to = from) => {
    const { start, end, text, selection } = indentation(code, from, to);
    const result = code.slice(0, start) + text + code.slice(end);
    return { result, selection, selected: result.slice(...selection) };
};

describe("indent unit", () => {
    it.each(["", "int x;", "    x = 1", "a\tb"])("is four spaces in %j", (code) => {
        expect(indentUnit(code)).toBe("    ");
    });

    it("is a tab once a line is indented with one, so that the two are never mixed", () => {
        expect(indentUnit("def f():\n\treturn 1")).toBe("\t");
    });
});

describe("Tab with nothing selected", () => {
    it.each([
        ["", 0, "    ", 4],
        ["ab", 1, "a    b", 5],
        ["a\n\nb", 2, "a\n    \nb", 6],
    ])("types an indent into %j at %i", (code, caret, result, after) => {
        expect(tab(code, caret)).toMatchObject({ result, selection: [after, after] });
    });

    it("types a tab into code indented with tabs", () => {
        expect(tab("\tx\n", 3).result).toBe("\tx\n\t");
    });
});

describe("Tab with a selection", () => {
    it("indents every line the selection touches and keeps it on the same text", () => {
        expect(tab("aa\nbb\ncc", 1, 4)).toMatchObject({ result: "    aa\n    bb\ncc", selected: "a\n    b" });
    });

    it("moves a single line instead of typing over the selection", () => {
        expect(tab("abc", 1, 2)).toMatchObject({ result: "    abc", selected: "b" });
    });

    it("keeps the new indent selected when the selection starts at the start of a line", () => {
        expect(tab("x\naa\nbb", 2, 7)).toMatchObject({ result: "x\n    aa\n    bb", selected: "    aa\n    bb" });
    });

    it("leaves the line after a trailing line break alone", () => {
        expect(tab("aa\nbb", 0, 3)).toMatchObject({ result: "    aa\nbb", selected: "    aa\n" });
    });

    it("leaves empty lines empty", () => {
        expect(tab("a\n\nb", 0, 4).result).toBe("    a\n\n    b");
        expect(tab("\nab", 0, 3).result).toBe("\n    ab");
    });

    it("changes nothing when only an empty line is selected", () => {
        expect(tab("a\n\nb", 2, 3).result).toBe("a\n\nb");
    });

    it("uses tabs on code indented with tabs", () => {
        expect(tab("\ta\n\tb", 0, 5).result).toBe("\t\ta\n\t\tb");
    });
});

describe("the chosen indent", () => {
    it.each([
        ["2", "int x;", "  "],
        ["4", "int x;", "    "],
        ["tab", "int x;", "\t"],
        ["2", "def f():\n\treturn 1", "\t"],
        ["tab", "def f():\n    return 1", "    "],
        ["tab", "/*\n * a comment\n */", "\t"],
    ])("is %j unless %j already indents the other way", (preference, code, unit) => {
        expect(indentUnit(code, preference)).toBe(unit);
    });

    it("is what Tab types and indents with", () => {
        expect(indentation("ab", 1, 1, "2")).toMatchObject({ text: "  ", selection: [3, 3] });
        expect(indentation("a\nb", 0, 3, "tab").text).toBe("\ta\n\tb");
    });
});
