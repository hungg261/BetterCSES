import { describe, expect, it, vi } from "vitest";
import { createProblemMetadataRepository } from "../../../src/data/problem-metadata-repository.js";

const REMOTE = "https://raw.githubusercontent.com/hungg261/BetterCSES/refs/heads/master/database/";
const ok = (data) => ({ ok: true, json: async () => data });

const create = (respond) => {
    const fetch = vi.fn(async (url) => respond(url));
    const getLocalUrl = vi.fn((path) => `ext://${path}`);
    return { fetch, getLocalUrl, repository: createProblemMetadataRepository({ fetch, getLocalUrl }) };
};
const databases = (url) => ok(url.endsWith("tags.json") ? { 1: ["dp"] } : { 1: ["Think."] });

describe("problem metadata repository", () => {
    it("requests nothing until asked", () => {
        const { fetch } = create(databases);

        expect(fetch).not.toHaveBeenCalled();
    });

    it("downloads each database once, even for simultaneous lookups", async () => {
        const { fetch, repository } = create(databases);

        const tags = await Promise.all([repository.getTags("1"), repository.getTags("1"), repository.getTags("2")]);
        const tips = await Promise.all([repository.getTips("1"), repository.getTips("2")]);

        expect(tags).toEqual([["dp"], ["dp"], []]);
        expect(tips).toEqual([["Think."], []]);
        expect(fetch.mock.calls.map(([url]) => url)).toEqual([`${REMOTE}tags.json`, `${REMOTE}tips.json`]);
    });

    it("falls back to the bundled database", async () => {
        const { fetch, repository } = create((url) => {
            if (url.startsWith(REMOTE)) throw new TypeError("offline");
            return ok({ 7: ["local"] });
        });

        await expect(repository.getTags("7")).resolves.toEqual(["local"]);
        expect(fetch.mock.calls[1][0]).toBe("ext://database/tags.json");
    });

    it("finds nothing when no database can be read", async () => {
        const { repository } = create(() => {
            throw new TypeError("offline");
        });

        await expect(repository.getTips("1")).resolves.toEqual([]);
    });

    it("rejects every lookup in an unusable database", async () => {
        const { repository } = create(() => ok(null));

        await expect(repository.getTags("1")).rejects.toThrow(TypeError);
        await expect(repository.getTags("1")).rejects.toThrow(TypeError);
    });
});
