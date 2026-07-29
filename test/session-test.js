import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { loadSession, parseSessionData, saveSession } from "../dist/session.js";

const invalidSession = JSON.stringify({
  metadata: {
    id: "session-1",
    model: "test-model",
    cwd: "D:/test",
    startTime: "2026-07-28T00:00:00.000Z",
    messageCount: 1,
  },
  openaiMessages: "not-an-array",
});

const validSession = {
  metadata: {
    id: "session-1",
    model: "test-model",
    cwd: "D:/test",
    startTime: "2026-07-28T00:00:00.000Z",
    messageCount: 0,
  },
  openaiMessages: [],
};

assert.equal(parseSessionData(invalidSession), null);

assert.deepEqual(
  parseSessionData(JSON.stringify(validSession)),
  validSession,
);

const tempRoot = mkdtempSync(join(tmpdir(), "mini-claude-session-"));
const sessionDir = join(tempRoot, "sessions"); // 此目录尚不存在
try {
  saveSession("roundtrip", validSession, sessionDir);
  assert.deepEqual(loadSession("roundtrip", sessionDir), validSession);
} finally {
  rmSync(tempRoot, { recursive: true, force: true });
}

console.log("Session parser validation tests passed.");
