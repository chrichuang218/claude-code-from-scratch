import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Agent } from "../dist/agent.js";
import { stopSpinner } from "../dist/ui.js";

const originalCwd = process.cwd();
const isolatedCwd = mkdtempSync(join(tmpdir(), "mini-claude-spinner-"));
process.chdir(isolatedCwd);

const agent = new Agent({
  anthropicBaseURL: "http://127.0.0.1:1",
  apiKey: "test-key",
  maxTurns: 1,
});

try {
  await assert.rejects(agent.chat("trigger connection failure"));
  assert.equal(
    process.getActiveResourcesInfo().includes("Timeout"),
    false,
    "failed API calls must not leave the spinner timer running",
  );
} finally {
  stopSpinner();
  await agent.close();
  process.chdir(originalCwd);
  rmSync(isolatedCwd, { recursive: true, force: true });
}

console.log("Agent spinner cleanup test passed.");
