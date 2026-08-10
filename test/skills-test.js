import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { discoverSkills, resetSkillCache } from "../dist/skills.js";

function writeSkill(root, relativeDir, name, description = `${name} skill`) {
  const skillDir = join(root, relativeDir, name);
  mkdirSync(skillDir, { recursive: true });
  writeFileSync(
    join(skillDir, "SKILL.md"),
    `---\nname: ${name}\ndescription: ${description}\n---\n\nRun ${name}.\n`,
  );
}

const originalCwd = process.cwd();
const projectRoot = mkdtempSync(join(tmpdir(), "mini-claude-skills-"));

try {
  writeSkill(projectRoot, join(".mini-claude", "skills", "user"), "user-only");
  writeSkill(projectRoot, join(".mini-claude", "skills", "user"), "shared", "user shared");
  writeSkill(projectRoot, join(".mini-claude", "skills", "project"), "project-only");
  writeSkill(projectRoot, join(".mini-claude", "skills", "project"), "shared", "project shared");
  writeSkill(projectRoot, join(".mini-claude", "skills"), "direct-legacy");
  writeSkill(projectRoot, join(".claude", "skills"), "legacy");

  process.chdir(projectRoot);
  resetSkillCache();

  const skills = discoverSkills();
  const byName = new Map(skills.map((skill) => [skill.name, skill]));

  assert.deepEqual([...byName.keys()].sort(), ["project-only", "shared", "user-only"]);
  assert.equal(byName.get("user-only").source, "user");
  assert.equal(byName.get("project-only").source, "project");
  assert.equal(byName.get("shared").source, "project");
  assert.equal(byName.get("shared").description, "project shared");
  assert.equal(
    byName.get("shared").skillDir,
    join(projectRoot, ".mini-claude", "skills", "project", "shared"),
  );
} finally {
  resetSkillCache();
  process.chdir(originalCwd);
  rmSync(projectRoot, { recursive: true, force: true });
}

console.log("Project-local skills discovery test passed.");
