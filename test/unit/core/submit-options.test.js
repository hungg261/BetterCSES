import { describe, expect, it } from "vitest";
import { chooseOption, isLanguageLocked, parseSubmitOptions } from "../../../src/core/submit-options.js";

const OPTIONS = 'var options = {"C++":["C++11","C++20"],"Python3":["CPython3","PyPy3"],"Rust":[2018,2021]}';
const DEFAULTS = 'var defaults = {"C++":"C++20","Rust":"2021"}';
const script = (...lines) => ["var type = [];", "type[1068] = 0", ...lines, "var task = 1068"].join("\n");

describe("parsing the option literals", () => {
    it("lists the options and the default of each language", () => {
        expect([...parseSubmitOptions(script(OPTIONS, DEFAULTS))]).toEqual([
            ["C++", { options: ["C++11", "C++20"], defaultOption: "C++20" }],
            // Without a listed default the page selects the first entry.
            ["Python3", { options: ["CPython3", "PyPy3"], defaultOption: "CPython3" }],
            // Numbers in the page's script are the strings the form sends.
            ["Rust", { options: ["2018", "2021"], defaultOption: "2021" }],
        ]);
    });

    it("copes with indentation, semicolons and Windows line endings", () => {
        const source = `\t${OPTIONS};\r\n\t${DEFAULTS};\r\n`;

        expect(parseSubmitOptions(source).get("C++").options).toEqual(["C++11", "C++20"]);
    });

    it("has no default for a language without options", () => {
        const source = script('var options = {"C++":[]}', "var defaults = {}");

        expect(parseSubmitOptions(source).get("C++")).toEqual({ options: [], defaultOption: null });
    });

    it.each([
        ["no options", script(DEFAULTS)],
        ["no defaults", script(OPTIONS)],
        ["a literal that is not JSON", script("var options = {'C++': []}", DEFAULTS)],
        ["options that are not a list", script('var options = {"C++":"C++20"}', DEFAULTS)],
        ["options that are not names", script('var options = {"C++":[{"v":1}]}', DEFAULTS)],
        ["an empty script", ""],
    ])("gives up on a script with %s", (_name, source) => {
        expect(parseSubmitOptions(source)).toBeNull();
    });
});

describe("locked language", () => {
    it("is one the page's own type table marks", () => {
        const source = "type[1068] = 0\ntype[2000] = 1\ntype[3000] = 10\ntype[12000] = 1";

        expect(isLanguageLocked(source, "2000")).toBe(true);
        expect(["1068", "3000", "200", "4000"].map((id) => isLanguageLocked(source, id))).toEqual([
            false,
            false,
            false,
            false,
        ]);
    });
});

describe("choosing an option", () => {
    const language = { options: ["CPython3", "PyPy3"], defaultOption: "PyPy3" };

    it("takes the remembered one when the language offers it", () => {
        expect(chooseOption(language, "CPython3")).toBe("CPython3");
    });

    it.each([undefined, "", "C++17"])("takes CSES's default when %j was remembered", (remembered) => {
        expect(chooseOption(language, remembered)).toBe("PyPy3");
    });

    it("has nothing to take for a language without options", () => {
        expect(chooseOption({ options: [], defaultOption: null }, "PyPy3")).toBeNull();
    });
});
