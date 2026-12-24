import { describe, expect, it } from "vitest";
import { getSourceFileName } from "../../../src/core/source-file.js";

describe("getSourceFileName", () => {
    it.each([
        ["Assembly", "code.asm"],
        ["C", "code.c"],
        ["C++", "code.cpp"],
        ["Haskell", "code.hs"],
        ["Java", "code.java"],
        ["Make", "Makefile"],
        ["Node.js", "code.js"],
        ["Pascal", "code.pas"],
        ["Python2", "code.py"],
        ["Python3", "code.py"],
        ["Ruby", "code.rb"],
        ["Rust", "code.rs"],
        ["Scala", "code.scala"],
    ])("names %s code %s", (language, name) => {
        expect(getSourceFileName(language)).toBe(name);
    });

    it.each(["", "Brainfuck", "toString", "__proto__"])("falls back to the former name for %o", (language) => {
        expect(getSourceFileName(language)).toBe("code.cpp");
    });
});
