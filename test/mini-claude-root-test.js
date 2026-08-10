import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { McpManager } from "../dist/mcp.js";
import { loadClaudeMd } from "../dist/prompt.js";
import { getAvailableAgentTypes, resetAgentCache } from "../dist/subagent.js";
import { loadPermissionRules, resetPermissionCache } from "../dist/tools.js";

const originalCwd = process.cwd();
const tempDir = mkdtempSync(join(tmpdir(), "mini-claude-root-"));
const mcpServerPath = join(originalCwd, "test", "mcp-server.cjs");

try {
  mkdirSync(join(tempDir, ".mini-claude", "rules"), { recursive: true });
  mkdirSync(join(tempDir, ".mini-claude", "agents"), { recursive: true });
  mkdirSync(join(tempDir, ".claude", "rules"), { recursive: true });
  mkdirSync(join(tempDir, ".claude", "agents"), { recursive: true });

  writeFileSync(join(tempDir, ".mini-claude", "rules", "mini.md"), "MINI_RULE");
  writeFileSync(join(tempDir, ".claude", "rules", "legacy.md"), "LEGACY_RULE");
  writeFileSync(
    join(tempDir, ".mini-claude", "agents", "mini-agent.md"),
    "---\nname: mini-agent\ndescription: mini\n---\nMINI_AGENT",
  );
  writeFileSync(
    join(tempDir, ".claude", "agents", "legacy-agent.md"),
    "---\nname: legacy-agent\ndescription: legacy\n---\nLEGACY_AGENT",
  );
  writeFileSync(
    join(tempDir, ".mini-claude", "settings.json"),
    JSON.stringify({
      permissions: { allow: ["read_file"], deny: [] },
      mcpServers: { mini: { command: process.execPath, args: [mcpServerPath] } },
    }),
  );
  writeFileSync(
    join(tempDir, ".claude", "settings.json"),
    JSON.stringify({
      permissions: { allow: [], deny: ["run_shell"] },
      mcpServers: { legacySettings: { command: process.execPath, args: [mcpServerPath] } },
    }),
  );
  writeFileSync(
    join(tempDir, ".mcp.json"),
    JSON.stringify({
      mcpServers: { legacyMcp: { command: process.execPath, args: [mcpServerPath] } },
    }),
  );

  process.chdir(tempDir);
  resetAgentCache();
  resetPermissionCache();

  const prompt = loadClaudeMd();
  assert.match(prompt, /MINI_RULE/);
  assert.doesNotMatch(prompt, /LEGACY_RULE/);

  const agentNames = getAvailableAgentTypes().map((agent) => agent.name);
  assert.ok(agentNames.includes("mini-agent"));
  assert.ok(!agentNames.includes("legacy-agent"));

  assert.deepEqual(loadPermissionRules(), {
    allow: [{ tool: "read_file", pattern: null }],
    deny: [],
  });

  const mcpManager = new McpManager();
  await mcpManager.loadAndConnect();
  try {
    const toolNames = mcpManager.getToolDefinitions().map((tool) => tool.name);
    assert.ok(toolNames.some((name) => name.startsWith("mcp__mini__")));
    assert.ok(!toolNames.some((name) => name.includes("legacy")));
  } finally {
    await mcpManager.disconnectAll();
  }

  console.log("Unified .mini-claude root test passed.");
} finally {
  process.chdir(originalCwd);
  resetAgentCache();
  resetPermissionCache();
  rmSync(tempDir, { recursive: true, force: true });
}
