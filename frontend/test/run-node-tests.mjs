import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const cwd = realpathSync.native(fileURLToPath(new URL("../", import.meta.url)));
const args = process.argv.slice(2);
const coverage = args[0] === "--coverage-logic";
if (coverage) {
  args.shift();
  args.unshift(
    "--import=./test/logic-coverage-loader.mjs",
    "--experimental-test-coverage",
    "--test-coverage-include=src/features/board/store/*.ts",
    "--test-coverage-include=src/features/board/utils/position.ts",
    "--test-coverage-include=src/features/board/utils/reorder.ts",
    "test/board-position.test.mjs",
    "--test-coverage-lines=50",
    "--test-coverage-functions=50",
    "--test-coverage-branches=50",
    "test/kanban-state.test.mjs",
  );
}
if (!args.some((arg) => !arg.startsWith("-"))) args.push("test/*.test.mjs");
const result = spawnSync(process.execPath, ["--test", ...args], {
  cwd,
  env: coverage ? { ...process.env, KANBAN_LOGIC_COVERAGE: "1" } : process.env,
  stdio: "inherit",
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
