import assert from "node:assert/strict";
import { PassThrough } from "node:stream";

import { runRepl } from "../dist/cli.js";

const input = new PassThrough();
const output = new PassThrough();
const agent = {
  setConfirmFn() {},
  setPlanApprovalFn() {},
};

let settled = false;
const repl = runRepl(agent, input, output).then(() => {
  settled = true;
});

await new Promise((resolve) => setImmediate(resolve));
assert.equal(settled, false, "REPL must stay alive while readline is open");

input.write("exit\n");
await repl;
assert.equal(settled, true, "REPL must finish after readline closes");

console.log("REPL lifecycle test passed.");
