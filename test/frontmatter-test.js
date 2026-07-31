import assert from "node:assert/strict";

import { formatFrontmatter, parseFrontmatter } from "../dist/frontmatter.js";

const meta = {
  title: "Agent Notes",
  source: "https://example.com/notes:42",
};
const body = "Remember tool results.";

const formatted = formatFrontmatter(meta, body);
const parsed = parseFrontmatter(formatted);

assert.deepEqual(parsed, { meta, body });

const malformedFrontmatter = [
  "---",
  "title: Broken",
  "Body without closing delimiter.",
].join("\n");

assert.deepEqual(parseFrontmatter(malformedFrontmatter), {
  meta: {},
  body: malformedFrontmatter,
});

console.log("Frontmatter roundtrip test passed.");
