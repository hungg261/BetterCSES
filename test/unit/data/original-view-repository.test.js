import { describe, expect, it } from "vitest";
import { createOriginalViewRepository } from "../../../src/data/original-view-repository.js";

const memory = () => {
    const items = new Map();
    return {
        getItem: (key) => items.get(key) ?? null,
        setItem: (key, value) => items.set(key, String(value)),
        removeItem: (key) => items.delete(key),
    };
};

describe("original view repository", () => {
    it("answers yes once, and only for the page it was asked about", () => {
        const storage = memory();
        const views = createOriginalViewRepository(() => storage);
        views.keep("/problemset/task/1068");

        expect(views.take("/problemset/task/1083")).toBe(false);
        expect(views.take("/problemset/task/1068")).toBe(true);
        expect(views.take("/problemset/task/1068")).toBe(false);
    });

    it("does without storage that is blocked", () => {
        const views = createOriginalViewRepository(() => {
            throw new Error("SecurityError");
        });

        expect(() => views.keep("/a")).not.toThrow();
        expect(views.take("/a")).toBe(false);
    });
});
