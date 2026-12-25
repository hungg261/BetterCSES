import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../../../src/core/settings.js";
import { createSettingsRepository } from "../../../src/data/settings-repository.js";
import { memoryStorage } from "../../support/settings.js";

describe("settings repository", () => {
    it("reads complete settings from what is stored", async () => {
        const repository = createSettingsRepository(memoryStorage({ settings: { tags: false, indent: "9" } }));

        await expect(repository.load()).resolves.toEqual({ ...DEFAULT_SETTINGS, tags: false });
    });

    it("merges a change into the stored settings and leaves other keys alone", async () => {
        const storage = memoryStorage({ language: "C++", settings: { tags: false } });
        await createSettingsRepository(storage).save({ tips: false });

        expect(storage.stored).toEqual({ language: "C++", settings: { tags: false, tips: false } });
    });

    it("keeps both of two changes made in a row, and reads them back", async () => {
        const storage = memoryStorage();
        const repository = createSettingsRepository(storage);

        repository.save({ tags: false });
        repository.save({ tips: false });
        const loaded = await repository.load();

        expect(storage.stored.settings).toEqual({ tags: false, tips: false });
        expect(loaded).toMatchObject({ tags: false, tips: false });
    });

    it("goes on after a write that failed", async () => {
        const storage = memoryStorage();
        let fail = true;
        const repository = createSettingsRepository({
            get: storage.get,
            set: async (items) => {
                if (fail) {
                    fail = false;
                    throw new Error("quota");
                }
                await storage.set(items);
            },
        });

        const first = repository.save({ tags: false });
        const second = repository.save({ tips: false });

        await expect(first).rejects.toThrow("quota");
        await expect(second).resolves.toBeUndefined();
        expect(storage.stored.settings).toEqual({ tips: false });
        await expect(repository.load()).resolves.toMatchObject({ tags: true, tips: false });
    });
});
