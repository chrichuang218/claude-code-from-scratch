import { join } from "node:path";

export function getMiniClaudeRoot(cwd = process.cwd()): string {
  return join(cwd, ".mini-claude");
}
