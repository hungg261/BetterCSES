// The languages CSES lists on https://cses.fi/howto/.
const FILE_NAMES = new Map([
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
]);

/**
 * The name pasted code is uploaded under. A language missing from the list gets "code.cpp",
 * the name every upload had before.
 *
 * @param {string} language value of the submit form's language field
 */
export const getSourceFileName = (language) => FILE_NAMES.get(language) ?? "code.cpp";
