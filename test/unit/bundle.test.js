// js/ is committed so that the extension loads without a build; it must match src/.

import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { expect, it } from "vitest";

const script = fileURLToPath(new URL("../../scripts/build.mjs", import.meta.url));

it("ships bundles that are up to date with src/", async () => {
    await expect(promisify(execFile)(process.execPath, [script, "--check"])).resolves.toMatchObject({ stderr: "" });
});
