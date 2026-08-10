import os
import sys
import tempfile
import unittest
from pathlib import Path

_PYTHON_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(_PYTHON_DIR))

from mini_claude.skills import discover_skills, get_skill_by_name, reset_skill_cache  # noqa: E402


def write_skill(root: Path, scope: str, directory: str, name: str, body: str) -> None:
    skill_dir = root / ".mini-claude" / "skills" / scope / directory
    skill_dir.mkdir(parents=True, exist_ok=True)
    (skill_dir / "SKILL.md").write_text(
        f"---\nname: {name}\ndescription: test\n---\n{body}\n",
        encoding="utf-8",
    )


class TestSkillDiscovery(unittest.TestCase):
    def setUp(self):
        self.original_cwd = Path.cwd()
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        os.chdir(self.root)
        reset_skill_cache()

    def tearDown(self):
        os.chdir(self.original_cwd)
        reset_skill_cache()
        self.temp.cleanup()

    def test_project_overrides_same_named_user_skill(self):
        write_skill(self.root, "user", "shared-user", "shared", "user body")
        write_skill(self.root, "project", "shared-project", "shared", "project body")
        reset_skill_cache()

        skill = get_skill_by_name("shared")
        self.assertEqual(skill.source, "project")
        self.assertIn("project body", skill.prompt_template)

    def test_cache_reset_discovers_new_skill(self):
        self.assertEqual(discover_skills(), [])
        write_skill(self.root, "user", "new-skill", "new-skill", "new body")
        self.assertEqual(discover_skills(), [])
        reset_skill_cache()
        self.assertEqual(get_skill_by_name("new-skill").source, "user")


if __name__ == "__main__":
    unittest.main()
