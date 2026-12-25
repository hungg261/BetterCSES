import { describe, expect, it } from "vitest";
import { createDraftRepository } from "../../../src/data/draft-repository.js";

const memory = () => {
    const items = new Map();
    return {
        items,
        getItem: (key) => items.get(key) ?? null,
        setItem: (key, value) => items.set(key, String(value)),
        removeItem: (key) => items.delete(key),
    };
};

describe("draft repository", () => {
    it("keeps the code of each problem apart", () => {
        const storage = memory();
        const drafts = createDraftRepository(() => storage);
        drafts.save("1068", "int main() {}");
        drafts.save("1083", "print()");

        expect([drafts.load("1068"), drafts.load("1083"), drafts.load("1069")]).toEqual(["int main() {}", "print()", ""]);
        expect([...storage.items.keys()]).toEqual(["bettercses:draft:1068", "bettercses:draft:1083"]);
    });

    it("forgets a problem once its box is emptied", () => {
        const storage = memory();
        const drafts = createDraftRepository(() => storage);
        drafts.save("1068", "x");
        drafts.save("1068", "");

        expect(storage.items.size).toBe(0);
    });

    it("does without a draft when storage is blocked", () => {
        const drafts = createDraftRepository(() => {
            throw new DOMException("blocked", "SecurityError");
        });

        expect(() => drafts.save("1068", "x")).not.toThrow();
        expect(drafts.load("1068")).toBe("");
    });

    it("does without a draft when storage is full", () => {
        const storage = {
            ...memory(),
            setItem: () => {
                throw new DOMException("full", "QuotaExceededError");
            },
        };

        expect(() => createDraftRepository(() => storage).save("1068", "x")).not.toThrow();
    });
});
