import js from "@eslint/js";
import globals from "globals";

/** Keeps the dependencies between the layers of src/ pointing one way. */
const layer = (name, forbidden) => ({
    files: [`src/${name}/**/*.js`],
    rules: {
        "no-restricted-imports": [
            "error",
            {
                patterns: forbidden.map((other) => ({
                    regex: `(^|/)${other}/`,
                    message: `src/${name} must not depend on src/${other}.`,
                })),
            },
        ],
    },
});

export default [
    { ignores: ["js/**", "coverage/**"] },
    js.configs.recommended,
    {
        files: ["src/**/*.js"],
        languageOptions: { sourceType: "module", globals: { ...globals.browser, ...globals.webextensions } },
        rules: { eqeqeq: "error", "prefer-const": "error", "no-var": "error" },
    },
    layer("core", ["data", "ui", "features", "content", "popup"]),
    layer("data", ["ui", "features", "content", "popup"]),
    layer("ui", ["data", "features", "content", "popup"]),
    layer("features", ["data", "content", "popup"]),
    {
        // Extension APIs are reached only through the services wired in src/content.
        files: ["src/{core,data,ui,features}/**/*.js"],
        rules: { "no-restricted-globals": ["error", "chrome", "browser"] },
    },
    {
        files: ["test/**/*.js", "scripts/**/*.mjs", "*.config.js"],
        languageOptions: {
            sourceType: "module",
            globals: { ...globals.node, ...globals.browser, ...globals.webextensions },
        },
    },
];
