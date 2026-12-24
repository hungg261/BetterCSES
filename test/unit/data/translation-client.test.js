import { describe, expect, it, vi } from "vitest";
import { createTranslationClient } from "../../../src/data/translation-client.js";

const respond = (data) => vi.fn(async () => ({ json: async () => data }));

describe("translation client", () => {
    it("asks for an English to target translation of the encoded text", async () => {
        const fetch = respond([[["xin chào"]]]);
        await createTranslationClient({ fetch }).translate("a & b?", "vi");

        expect(fetch).toHaveBeenCalledWith(
            "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=a%20%26%20b%3F"
        );
    });

    it("joins the translated sentences", async () => {
        const fetch = respond([[["Một. ", "One. "], ["Hai.", "Two."]]]);

        await expect(createTranslationClient({ fetch }).translate("One. Two.", "vi")).resolves.toBe("Một. Hai.");
    });

    it.each([
        ["the request fails", vi.fn(async () => Promise.reject(new TypeError("offline")))],
        ["the answer is not JSON", vi.fn(async () => ({ json: async () => Promise.reject(new SyntaxError("html")) }))],
        ["the answer has another shape", respond({ error: "rate limited" })],
    ])("returns the original text when %s", async (_label, fetch) => {
        await expect(createTranslationClient({ fetch }).translate("Keep me", "fr")).resolves.toBe("Keep me");
    });
});
