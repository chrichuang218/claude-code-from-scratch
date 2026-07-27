import assert from "node:assert/strict";

import { appendSkippedOpenAIToolResults } from "../dist/openai-messages.js";

const messages = [];
const toolCalls = [
  {
    id: "call_A",
    type: "function",
    function: { name: "read_file", arguments: "{}" },
  },
  {
    id: "call_B",
    type: "function",
    function: { name: "write_file", arguments: "{}" },
  },
];
const reason = "Tool call skipped because the request was aborted.";

appendSkippedOpenAIToolResults(messages, toolCalls, reason);

assert.deepEqual(messages, [
  {
    role: "tool",
    tool_call_id: "call_A",
    content: reason,
  },
  {
    role: "tool",
    tool_call_id: "call_B",
    content: reason,
  },
]);

console.log("OpenAI skipped tool-call messages test passed.");
