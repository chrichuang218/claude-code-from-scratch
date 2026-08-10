import os
import tempfile
import unittest
from pathlib import Path

from mini_claude.skills import discover_skills, reset_skill_cache


def write_skill(root: Path, relative_dir: Path, name: str, description: str) -> None:
    skill_dir = root / relative_dir / name
    skill_dir.mkdir(parents=True)
    (skill_dir / "SKILL.md").write_text(
        f"---\nname: {name}\ndescription: {description}\n---\n\nRun {name}.\n",
        encoding="utf-8",
    )


class SkillsDiscoveryTest(unittest.TestCase):
    def test_user_then_project_with_project_override(self) -> None:
        original_cwd = Path.cwd()
        with tempfile.TemporaryDirectory(prefix="mini-claude-skills-") as temp:
            root = Path(temp)
            write_skill(root, Path(".mini-claude/skills/user"), "user-only", "user")
            write_skill(root, Path(".mini-claude/skills/user"), "shared", "user shared")
            write_skill(root, Path(".mini-claude/skills/project"), "project-only", "project")
            write_skill(root, Path(".mini-claude/skills/project"), "shared", "project shared")
            write_skill(root, Path(".mini-claude/skills"), "direct-legacy", "direct")
            write_skill(root, Path(".claude/skills"), "legacy", "legacy")

            try:
                os.chdir(root)
                reset_skill_cache()
                by_name = {skill.name: skill for skill in discover_skills()}

                self.assertEqual(
                    sorted(by_name),
                    ["project-only", "shared", "user-only"],
                )
                self.assertEqual(by_name["user-only"].source, "user")
                self.assertEqual(by_name["project-only"].source, "project")
                self.assertEqual(by_name["shared"].source, "project")
                self.assertEqual(by_name["shared"].description, "project shared")
            finally:
                reset_skill_cache()
                os.chdir(original_cwd)


if __name__ == "__main__":
    unittest.main()
