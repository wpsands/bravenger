#!/usr/bin/env node
/**
 * Claude Code PostToolUse hook: lint the Brain immediately after any agent
 * edits a company-brain/ markdown file, so violations are corrected in the
 * same turn instead of surfacing later in CI.
 *
 * Receives hook JSON on stdin. Exits 0 when the edit is out of scope or the
 * Brain passes; exits 2 with errors on stderr so Claude sees the failures
 * and can self-correct.
 */

import path from "node:path";
import { brainOf } from "../utils.js";

function readStdin() {
  return new Promise((resolve) => {
    let data = "";
    process.stdin.on("data", (chunk) => (data += chunk));
    process.stdin.on("end", () => resolve(data));
  });
}

async function main() {
  let payload;
  try {
    payload = JSON.parse(await readStdin());
  } catch {
    process.exit(0); // malformed input — don't block
  }

  const filePath = payload?.tool_input?.file_path;
  if (!filePath || !filePath.endsWith(".md")) process.exit(0);

  const resolved = path.resolve(payload.cwd ?? process.cwd(), filePath);
  const brainDir = brainOf(resolved);
  if (!brainDir) process.exit(0);

  let lint;
  try {
    ({ lint } = await import("../lint-brain.js"));
  } catch {
    // Dependencies not installed (fresh copy) — skip rather than block edits.
    console.error("Brain lint hook skipped: run `npm install` to enable edit-time linting.");
    process.exit(0);
  }

  const failures = lint(brainDir).filter((r) => !r.passed);
  if (failures.length === 0) process.exit(0);

  console.error(
    `Brain lint failed after editing ${path.relative(path.dirname(brainDir), resolved)}. Fix these before continuing:`
  );
  for (const { name, errors } of failures) {
    console.error(`\n${name}:`);
    for (const e of errors) console.error(`  • ${e}`);
  }
  process.exit(2);
}

main();
