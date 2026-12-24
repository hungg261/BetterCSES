import { describe, expect, it } from "vitest";
import { placeholderFor, splitOnPlaceholders } from "../../../src/core/translation-text.js";

describe("placeholders", () => {
    it("numbers each protected fragment", () => {
        expect(placeholderFor(3)).toBe(" MTH3XXX ");
    });

    it("splits text around them", () => {
        expect(splitOnPlaceholders(`a${placeholderFor(0)}b`)).toEqual([
            { text: "a " },
            { protectedIndex: 0 },
            { text: " b" },
        ]);
    });

    it("tolerates the spacing and case changes a translator makes", () => {
        expect(splitOnPlaceholders("mth 12 xxx then MTH0 XXX")).toEqual([
            { text: "" },
            { protectedIndex: 12 },
            { text: " then " },
            { protectedIndex: 0 },
            { text: "" },
        ]);
    });

    it("returns plain text unchanged", () => {
        expect(splitOnPlaceholders("MTHXXX is not one")).toEqual([{ text: "MTHXXX is not one" }]);
    });
});
