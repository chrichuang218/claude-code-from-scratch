import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  applyProjectSettings,
  loadProjectSettings,
  parseProjectSettings,
} from "../dist/config.js";

assert.deepEqual(
  parseProjectSettings({
    provider: "anthropic",
    apiKey: "  test-key  ",
    baseURL: " https://example.com/anthropic ",
    model: " test-model ",
    proxyURL: " ",
  }),
  {
    provider: "anthropic",
    apiKey: "test-key",
    baseURL: "https://example.com/anthropic",
    model: "test-model",
    proxyURL: undefined,
  },
);

assert.throws(
  () => parseProjectSettings({ provider: "other" }),
  /provider.*anthropic.*openai/,
);

assert.throws(
  () => parseProjectSettings({ provider: "anthropic", apiKey: "" }),
  /apiKey.*non-empty/,
);

const tempRoot = mkdtempSync(join(tmpdir(), "mini-claude-config-"));
try {
  assert.equal(loadProjectSettings(tempRoot), null);

  const configDir = join(tempRoot, ".mini-claude");
  mkdirSync(configDir);
  writeFileSync(
    join(configDir, "settings.json"),
    JSON.stringify({
      provider: "openai",
      apiKey: "local-key",
      model: "local-model",
      permissions: { allow: ["read_file"], deny: [] },
    }),
  );

  assert.deepEqual(loadProjectSettings(tempRoot), {
    provider: "openai",
    apiKey: "local-key",
    baseURL: undefined,
    model: "local-model",
    proxyURL: undefined,
  });
} finally {
  rmSync(tempRoot, { recursive: true, force: true });
}

const previousEnv = {
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  ANTHROPIC_BASE_URL: process.env.ANTHROPIC_BASE_URL,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  OPENAI_BASE_URL: process.env.OPENAI_BASE_URL,
  MINI_CLAUDE_MODEL: process.env.MINI_CLAUDE_MODEL,
  MINI_CLAUDE_PROXY_URL: process.env.MINI_CLAUDE_PROXY_URL,
};

try {
  process.env.OPENAI_API_KEY = "old-openai-key";
  process.env.OPENAI_BASE_URL = "https://old-openai.example.com";

  applyProjectSettings({
    provider: "anthropic",
    apiKey: "project-key",
    baseURL: "https://example.com/anthropic",
    model: "project-model",
    proxyURL: "http://proxy.example.com:8080",
  });

  assert.equal(process.env.ANTHROPIC_API_KEY, "project-key");
  assert.equal(process.env.ANTHROPIC_BASE_URL, "https://example.com/anthropic");
  assert.equal(process.env.OPENAI_API_KEY, undefined);
  assert.equal(process.env.OPENAI_BASE_URL, undefined);
  assert.equal(process.env.MINI_CLAUDE_MODEL, "project-model");
  assert.equal(process.env.MINI_CLAUDE_PROXY_URL, "http://proxy.example.com:8080");
} finally {
  for (const [name, value] of Object.entries(previousEnv)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
}

console.log("Project config tests passed.");
