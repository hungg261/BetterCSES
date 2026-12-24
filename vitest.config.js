import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        projects: [
            { test: { name: "unit", include: ["test/unit/**/*.test.js"], environment: "node" } },
            {
                test: {
                    name: "component",
                    include: ["test/component/**/*.test.js"],
                    environment: "jsdom",
                    environmentOptions: { jsdom: { url: "https://cses.fi/problemset/" } },
                    setupFiles: ["test/support/inner-text.js"],
                },
            },
            {
                test: {
                    name: "characterization",
                    include: ["test/characterization/**/*.test.js"],
                    environment: "node",
                },
            },
            {
                test: {
                    name: "e2e",
                    include: ["test/e2e/**/*.test.js"],
                    environment: "node",
                    testTimeout: 30_000,
                    hookTimeout: 60_000,
                },
            },
        ],
        coverage: { include: ["src/**/*.js"], exclude: ["src/**/*.d.ts"], reporter: ["text"] },
    },
});
