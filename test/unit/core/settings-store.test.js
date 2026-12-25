import { afterEach, describe, expect, it, vi } from "vitest";
import { createSettingsStore } from "../../../src/core/settings-store.js";
import { DEFAULT_SETTINGS } from "../../../src/core/settings.js";

afterEach(() => vi.restoreAllMocks());

const repository = (stored = DEFAULT_SETTINGS) => ({
    load: vi.fn(async () => ({ ...stored })),
    save: vi.fn(async () => {}),
});

describe("settings store", () => {
    it("holds the defaults until the stored settings are loaded", async () => {
        const store = createSettingsStore(repository({ ...DEFAULT_SETTINGS, tags: false }));
        expect(store.get()).toBe(DEFAULT_SETTINGS);

        await store.load();

        expect(store.get().tags).toBe(false);
    });

    it("announces a change at once, then saves only what changed", () => {
        const source = repository();
        const store = createSettingsStore(source);
        const seen = vi.fn();
        store.subscribe(seen);

        store.set({ tips: false });

        expect(store.get().tips).toBe(false);
        expect(seen).toHaveBeenCalledWith(store.get());
        expect(source.save).toHaveBeenCalledWith({ tips: false });
    });

    it("never lets an invalid value in", () => {
        const store = createSettingsStore(repository());
        store.set({ indent: "3" });

        expect(store.get().indent).toBe("4");
    });

    it("stops announcing to a listener that unsubscribed", () => {
        const store = createSettingsStore(repository());
        const seen = vi.fn();
        const unsubscribe = store.subscribe(seen);
        unsubscribe();
        store.set({ tips: false });

        expect(seen).not.toHaveBeenCalled();
    });

    it("tells the other listeners when one of them fails", () => {
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        const store = createSettingsStore(repository());
        const seen = vi.fn();
        store.subscribe(() => {
            throw new Error("broken");
        });
        store.subscribe(seen);

        store.set({ tips: false });

        expect(seen).toHaveBeenCalledOnce();
        expect(log).toHaveBeenCalledWith("BetterCSES: a setting could not be applied", expect.any(Error));
    });

    it("keeps a change that cannot be saved, without rejecting", async () => {
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        const store = createSettingsStore({ ...repository(), save: async () => Promise.reject(new Error("full")) });

        await expect(store.set({ tags: false })).resolves.toBeUndefined();

        expect(store.get().tags).toBe(false);
        expect(log).toHaveBeenCalledWith("BetterCSES: the settings could not be saved", expect.any(Error));
    });

    it("does not undo a change with a reading that was started before it", async () => {
        let finishReading;
        const store = createSettingsStore({
            ...repository(),
            load: () => new Promise((done) => (finishReading = done)),
        });

        const loading = store.load();
        store.set({ tags: false });
        finishReading({ ...DEFAULT_SETTINGS });
        await loading;

        expect(store.get().tags).toBe(false);
    });
});
