import json
import os
import tempfile
import unittest
from pathlib import Path

from mini_claude.config import (
    ProjectSettings,
    apply_project_settings,
    load_project_settings,
    parse_project_settings,
)


class ProjectSettingsTest(unittest.TestCase):
    def test_parses_same_fields_as_typescript(self) -> None:
        self.assertEqual(
            parse_project_settings(
                {
                    "provider": "anthropic",
                    "apiKey": "  test-key  ",
                    "baseURL": " https://example.com/anthropic ",
                    "model": " test-model ",
                    "proxyURL": " ",
                }
            ),
            ProjectSettings(
                provider="anthropic",
                api_key="test-key",
                base_url="https://example.com/anthropic",
                model="test-model",
                proxy_url=None,
            ),
        )

    def test_rejects_invalid_provider_and_empty_key(self) -> None:
        with self.assertRaisesRegex(ValueError, "provider"):
            parse_project_settings({"provider": "other", "apiKey": "key"})
        with self.assertRaisesRegex(ValueError, "apiKey"):
            parse_project_settings({"provider": "anthropic", "apiKey": ""})

    def test_loads_only_current_project_mini_claude_settings(self) -> None:
        with tempfile.TemporaryDirectory(prefix="mini-claude-config-") as temp:
            root = Path(temp)
            legacy_dir = root / ".claude"
            legacy_dir.mkdir()
            (legacy_dir / "settings.json").write_text(
                json.dumps({"api": {"provider": "openai", "apiKey": "legacy"}}),
                encoding="utf-8",
            )

            self.assertIsNone(load_project_settings(root))

            config_dir = root / ".mini-claude"
            config_dir.mkdir()
            (config_dir / "settings.json").write_text(
                json.dumps(
                    {
                        "provider": "openai",
                        "apiKey": "local-key",
                        "baseURL": "https://example.com/v1",
                        "model": "local-model",
                        "proxyURL": "http://proxy.example.com:8080",
                        "permissions": {"allow": ["read_file"], "deny": []},
                    }
                ),
                encoding="utf-8",
            )

            self.assertEqual(
                load_project_settings(root),
                ProjectSettings(
                    provider="openai",
                    api_key="local-key",
                    base_url="https://example.com/v1",
                    model="local-model",
                    proxy_url="http://proxy.example.com:8080",
                ),
            )

    def test_applies_project_settings_to_current_process_only(self) -> None:
        names = [
            "ANTHROPIC_API_KEY",
            "ANTHROPIC_BASE_URL",
            "OPENAI_API_KEY",
            "OPENAI_BASE_URL",
            "MINI_CLAUDE_MODEL",
            "MINI_CLAUDE_PROXY_URL",
        ]
        previous = {name: os.environ.get(name) for name in names}
        try:
            os.environ["OPENAI_API_KEY"] = "old-openai-key"
            apply_project_settings(
                ProjectSettings(
                    provider="anthropic",
                    api_key="project-key",
                    base_url="https://example.com/anthropic",
                    model="project-model",
                    proxy_url="http://proxy.example.com:8080",
                )
            )
            self.assertEqual(os.environ["ANTHROPIC_API_KEY"], "project-key")
            self.assertNotIn("OPENAI_API_KEY", os.environ)
            self.assertEqual(os.environ["MINI_CLAUDE_MODEL"], "project-model")
            self.assertEqual(
                os.environ["MINI_CLAUDE_PROXY_URL"],
                "http://proxy.example.com:8080",
            )
        finally:
            for name, value in previous.items():
                if value is None:
                    os.environ.pop(name, None)
                else:
                    os.environ[name] = value


if __name__ == "__main__":
    unittest.main()
