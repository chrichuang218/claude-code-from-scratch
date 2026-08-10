import { join } from "node:path";

/** Return the project-local directory owned by Mini Claude Code. */
export function getMiniClaudeRoot(cwd = process.cwd()): string {
  return join(cwd, ".mini-claude");
}
