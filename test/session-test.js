import assert from "node:assert/strict";

import { parseSessionData } from "../dist/session.js";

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

console.log("Session parser validation tests passed.");
