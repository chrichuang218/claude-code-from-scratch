import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { discoverSkills, getSkillByName, resetSkillCache } from "../src/skills.js";

const originalCwd = process.cwd();
let tempDir: string | undefined;

function writeSkill(root: string, scope: "user" | "project", dirName: string, name: string, body: string): void {
  const dir = join(root, ".mini-claude", "skills", scope, dirName);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "SKILL.md"), `---\nname: ${name}\ndescription: test\n---\n${body}\n`);
}

afterEach(() => {
  process.chdir(originalCwd);
  resetSkillCache();
  if (tempDir) rmSync(tempDir, { recursive: true, force: true });
  tempDir = undefined;
});

test("project skill overrides a same-named simulated user skill", () => {
  tempDir = mkdtempSync(join(tmpdir(), "mini-skills-"));
  writeSkill(tempDir, "user", "shared-user", "shared", "user body");
  writeSkill(tempDir, "project", "shared-project", "shared", "project body");
  process.chdir(tempDir);
  resetSkillCache();

  const skill = getSkillByName("shared");
  assert.equal(skill?.source, "project");
  assert.match(skill?.promptTemplate ?? "", /project body/);
});

test("cache reset makes a newly created skill discoverable", () => {
  tempDir = mkdtempSync(join(tmpdir(), "mini-skills-"));
  process.chdir(tempDir);
  resetSkillCache();
  assert.equal(discoverSkills().length, 0);

  writeSkill(tempDir, "user", "new-skill", "new-skill", "new body");
  assert.equal(discoverSkills().length, 0, "cached snapshot stays stable during a task");
  resetSkillCache();
  assert.equal(getSkillByName("new-skill")?.source, "user");
});
