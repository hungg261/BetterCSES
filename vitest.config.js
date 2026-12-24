import { defineConfig } from "vitest/config";

// The suites run side by side: on a busy machine, or a small CI runner, a test that takes half a
// second on its own can take several.
const testTimeout = 30_000;

export default defineConfig({
    test: {
        projects: [
            { test: { name: "unit", include: ["test/unit/**/*.test.js"], environment: "node", testTimeout } },
            {
                test: {
                    name: "component",
                    include: ["test/component/**/*.test.js"],
                    environment: "jsdom",
                    environmentOptions: { jsdom: { url: "https://cses.fi/problemset/" } },
                    setupFiles: ["test/support/inner-text.js"],
                    testTimeout,
                },
            },
            {
                test: {
                    name: "characterization",
                    include: ["test/characterization/**/*.test.js"],
                    environment: "node",
                    testTimeout,
                },
            },
            {
                test: {
                    name: "e2e",
                    include: ["test/e2e/**/*.test.js"],
                    environment: "node",
                    testTimeout,
                    hookTimeout: 60_000,
                },
            },
        ],
        coverage: { include: ["src/**/*.js"], exclude: ["src/**/*.d.ts"], reporter: ["text"] },
    },
});
