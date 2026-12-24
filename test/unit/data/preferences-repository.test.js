import { describe, expect, it, vi } from "vitest";
import { createPreferencesRepository } from "../../../src/data/preferences-repository.js";

const storage = () => ({ get: vi.fn(async () => ({ language: "C++" })), set: vi.fn(async () => {}) });

describe("preferences repository", () => {
    it("reads both choices under their existing storage keys", async () => {
        const area = storage();

        await expect(createPreferencesRepository(area).load()).resolves.toEqual({ language: "C++" });
        expect(area.get).toHaveBeenCalledWith(["language", "option"]);
    });

    it("saves each choice on its own", async () => {
        const area = storage();
        const preferences = createPreferencesRepository(area);

        await preferences.saveLanguage("Python3");
        await preferences.saveOption("CPython3");

        expect(area.set.mock.calls).toEqual([[{ language: "Python3" }], [{ option: "CPython3" }]]);
    });
});
