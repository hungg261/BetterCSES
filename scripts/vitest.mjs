// Starts Vitest from the path as it is spelled on disk. When Windows reports the drive letter in
// lowercase (VS Code terminals often do), Vitest loads itself twice and every test file fails.

import { realpathSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

process.chdir(realpathSync.native(process.cwd()));

const cli = fileURLToPath(new URL("../node_modules/vitest/vitest.mjs", import.meta.url));
await import(pathToFileURL(realpathSync.native(cli)).href);
