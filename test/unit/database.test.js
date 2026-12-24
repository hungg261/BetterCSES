// The databases are served straight from the repository to installed extensions,
// so a malformed entry reaches users without a release.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (name) => JSON.parse(readFileSync(new URL(`../../database/${name}.json`, import.meta.url), "utf8"));

describe.each(["tags", "tips"])("database/%s.json", (name) => {
    const entries = Object.entries(read(name));

    it("is keyed by numeric task IDs", () => {
        expect(entries.length).toBeGreaterThan(0);
        expect(entries.map(([id]) => id).filter((id) => !/^\d+$/.test(id))).toEqual([]);
    });

    it("maps every task to a non-empty list of distinct, non-blank strings", () => {
        const malformed = entries.filter(
            ([, values]) =>
                !Array.isArray(values) ||
                values.length === 0 ||
                values.some((value) => typeof value !== "string" || !value.trim()) ||
                new Set(values).size !== values.length
        );

        expect(malformed).toEqual([]);
    });
});
