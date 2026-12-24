import { createServer } from "node:http";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchJsonWithFallback, fetchJsonWithTimeout } from "../../../src/data/http.js";

const ok = (data) => ({ ok: true, json: async () => data });

/** A request that only ends when it is aborted. */
const hangingFetch = (_url, init) =>
    new Promise((_resolve, reject) => init.signal.addEventListener("abort", () => reject(new Error("aborted"))));

/** Headers arrive at once; the body only ends when the request is aborted. */
const stallingBody = async (url, init) => ({ ok: true, json: () => hangingFetch(url, init) });

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("fetchJsonWithTimeout", () => {
    it("resolves to the parsed body and leaves no timer behind", async () => {
        const fetch = vi.fn(async () => ok({ a: 1 }));

        await expect(fetchJsonWithTimeout(fetch, "u", 100)).resolves.toEqual({ a: 1 });
        expect(fetch).toHaveBeenCalledWith("u", { signal: expect.any(AbortSignal) });
        expect(vi.getTimerCount()).toBe(0);
    });

    it("rejects an error status", async () => {
        const fetch = async () => ({ ok: false, json: async () => ({}) });

        await expect(fetchJsonWithTimeout(fetch, "u", 100)).rejects.toThrow("HTTP error");
        expect(vi.getTimerCount()).toBe(0);
    });

    it("clears its timer when the request fails", async () => {
        const fetch = async () => {
            throw new TypeError("offline");
        };

        await expect(fetchJsonWithTimeout(fetch, "u", 100)).rejects.toThrow("offline");
        expect(vi.getTimerCount()).toBe(0);
    });

    it("aborts a request that takes too long", async () => {
        const result = expect(fetchJsonWithTimeout(hangingFetch, "u", 100)).rejects.toThrow("aborted");
        await vi.advanceTimersByTimeAsync(100);
        await result;
    });

    it("counts the body towards the time limit", async () => {
        const result = expect(fetchJsonWithTimeout(stallingBody, "u", 100)).rejects.toThrow("aborted");
        await vi.advanceTimersByTimeAsync(100);
        await result;
    });

    // The fakes above assume that aborting a request also interrupts a body being read.
    it("gives up on a real body that stops arriving", async () => {
        vi.useRealTimers();
        const server = createServer((_request, response) => {
            response.writeHead(200, { "content-type": "application/json" });
            response.write('{"1": [');
        });
        await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

        try {
            const url = `http://127.0.0.1:${server.address().port}/`;
            await expect(fetchJsonWithTimeout(fetch, url, 200)).rejects.toMatchObject({ name: "AbortError" });
        } finally {
            server.closeAllConnections();
            server.close();
        }
    });
});

describe("fetchJsonWithFallback", () => {
    const withRemote = (remote, local = async () => ok({ from: "local" })) =>
        vi.fn((url, init) => (url === "remote" ? remote(url, init) : local(url, init)));

    it("prefers the remote copy", async () => {
        const fetch = withRemote(async () => ok({ from: "remote" }));

        await expect(fetchJsonWithFallback(fetch, "remote", "local")).resolves.toEqual({ from: "remote" });
        expect(fetch).toHaveBeenCalledTimes(1);
    });

    it.each([
        [
            "a network error",
            async () => {
                throw new TypeError("offline");
            },
        ],
        ["an error status", async () => ({ ok: false })],
        [
            "an unreadable body",
            async () => ({
                ok: true,
                json: async () => {
                    throw new SyntaxError("bad");
                },
            }),
        ],
    ])("uses the local copy after %s", async (_label, remote) => {
        await expect(fetchJsonWithFallback(withRemote(remote), "remote", "local")).resolves.toEqual({ from: "local" });
    });

    it.each([
        ["headers", hangingFetch],
        ["body", stallingBody],
    ])("waits two seconds by default for the remote %s, then uses the local copy", async (_label, remote) => {
        const fetch = withRemote(remote);
        const result = fetchJsonWithFallback(fetch, "remote", "local");

        await vi.advanceTimersByTimeAsync(1999);
        expect(fetch).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(1);
        await expect(result).resolves.toEqual({ from: "local" });
    });

    it.each([
        [
            "cannot be fetched",
            async () => {
                throw new TypeError("missing");
            },
        ],
        [
            "is not JSON",
            async () => ({
                json: async () => {
                    throw new SyntaxError("bad");
                },
            }),
        ],
    ])("resolves to an empty object when the local copy %s too", async (_label, local) => {
        const remote = async () => ({ ok: false });

        await expect(fetchJsonWithFallback(withRemote(remote, local), "remote", "local")).resolves.toEqual({});
    });
});
