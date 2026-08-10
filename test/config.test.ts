import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  applyProjectSettings,
  loadProjectSettings,
  parseProjectSettings,
} from "../src/config.js";

const tempDirs: string[] = [];
const envNames = [
  "ANTHROPIC_API_KEY", "ANTHROPIC_BASE_URL",
  "OPENAI_API_KEY", "OPENAI_BASE_URL",
  "MINI_CLAUDE_MODEL", "MINI_CLAUDE_PROXY_URL",
] as const;
const originalEnv = Object.fromEntries(envNames.map((name) => [name, process.env[name]]));

afterEach(() => {
  for (const name of envNames) {
    const value = originalEnv[name];
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  while (tempDirs.length) rmSync(tempDirs.pop()!, { recursive: true, force: true });
});

test("project settings load only from .mini-claude/settings.json", () => {
  const cwd = mkdtempSync(join(tmpdir(), "mini-config-"));
  tempDirs.push(cwd);
  mkdirSync(join(cwd, ".mini-claude"));
  writeFileSync(join(cwd, ".mini-claude", "settings.json"), JSON.stringify({
    provider: "anthropic",
    apiKey: "local-key",
    baseURL: "https://example.invalid/anthropic",
    model: "test-model",
    proxyURL: "http://proxy.invalid:8080",
  }));

  assert.deepEqual(loadProjectSettings(cwd), {
    provider: "anthropic",
    apiKey: "local-key",
    baseURL: "https://example.invalid/anthropic",
    model: "test-model",
    proxyURL: "http://proxy.invalid:8080",
  });
});

test("settings containing only MCP configuration do not override API env", () => {
  const cwd = mkdtempSync(join(tmpdir(), "mini-config-"));
  tempDirs.push(cwd);
  mkdirSync(join(cwd, ".mini-claude"));
  writeFileSync(join(cwd, ".mini-claude", "settings.json"), JSON.stringify({ mcpServers: {} }));
  assert.equal(loadProjectSettings(cwd), null);
});

test("applyProjectSettings selects one provider and applies model and proxy", () => {
  applyProjectSettings(parseProjectSettings({
    provider: "openai",
    apiKey: "openai-key",
    baseURL: "https://example.invalid/v1",
    model: "test-model",
    proxyURL: "http://proxy.invalid:8080",
  }));

  assert.equal(process.env.OPENAI_API_KEY, "openai-key");
  assert.equal(process.env.OPENAI_BASE_URL, "https://example.invalid/v1");
  assert.equal(process.env.ANTHROPIC_API_KEY, undefined);
  assert.equal(process.env.MINI_CLAUDE_MODEL, "test-model");
  assert.equal(process.env.MINI_CLAUDE_PROXY_URL, "http://proxy.invalid:8080");
});
