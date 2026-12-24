// Builds the bundles, then runs every independent check side by side.

import { exec } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(exec);

const step = async (name, command) => {
    const started = Date.now();
    const finish = (ok, output) => ({ name, ok, output, seconds: (Date.now() - started) / 1000 });
    try {
        // CI=1 keeps vitest from silently recording snapshots that are missing.
        const env = { ...process.env, CI: "1", NO_COLOR: "1" };
        const { stdout, stderr } = await run(command, { env, maxBuffer: 32 * 1024 * 1024 });
        return finish(true, stdout + stderr);
    } catch (error) {
        return finish(false, `${error.stdout ?? ""}${error.stderr ?? ""}`);
    }
};

const report = (results) => {
    for (const { name, ok, output, seconds } of results) {
        console.log(`\n=== ${ok ? "PASS" : "FAIL"} ${name} (${seconds.toFixed(1)}s)\n${output.trim()}`);
        if (!ok) process.exitCode = 1;
    }
};

const build = await step("build", "npm run --silent build");
report([build]);

if (build.ok) {
    report(
        await Promise.all([
            step("lint", "npm run --silent lint"),
            step("typecheck", "npm run --silent typecheck"),
            step("unit and component tests", "npm run --silent test:unit"),
            step("characterization tests", "npm run --silent test:characterization"),
            step("browser tests", "npm run --silent test:e2e"),
        ])
    );
}
