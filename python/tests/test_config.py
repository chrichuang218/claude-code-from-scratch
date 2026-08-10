import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

_PYTHON_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(_PYTHON_DIR))

from mini_claude.config import (  # noqa: E402
    apply_project_settings,
    load_project_settings,
    parse_project_settings,
)


class TestProjectConfig(unittest.TestCase):
    def test_loads_project_local_settings(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            config_dir = root / ".mini-claude"
            config_dir.mkdir()
            (config_dir / "settings.json").write_text(json.dumps({
                "provider": "anthropic",
                "apiKey": "local-key",
                "baseURL": "https://example.invalid/anthropic",
                "model": "test-model",
                "proxyURL": "http://proxy.invalid:8080",
            }), encoding="utf-8")

            settings = load_project_settings(root)
            self.assertEqual(settings.provider, "anthropic")
            self.assertEqual(settings.api_key, "local-key")
            self.assertEqual(settings.proxy_url, "http://proxy.invalid:8080")

    def test_mcp_only_settings_do_not_override_api_environment(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            config_dir = root / ".mini-claude"
            config_dir.mkdir()
            (config_dir / "settings.json").write_text(
                json.dumps({"mcpServers": {}}), encoding="utf-8"
            )
            self.assertIsNone(load_project_settings(root))

    def test_apply_selects_one_provider_and_sets_model_and_proxy(self):
        settings = parse_project_settings({
            "provider": "openai",
            "apiKey": "openai-key",
            "baseURL": "https://example.invalid/v1",
            "model": "test-model",
            "proxyURL": "http://proxy.invalid:8080",
        })
        with patch.dict(os.environ, {"ANTHROPIC_API_KEY": "old"}, clear=True):
            apply_project_settings(settings)
            self.assertEqual(os.environ["OPENAI_API_KEY"], "openai-key")
            self.assertNotIn("ANTHROPIC_API_KEY", os.environ)
            self.assertEqual(os.environ["MINI_CLAUDE_MODEL"], "test-model")
            self.assertEqual(os.environ["MINI_CLAUDE_PROXY_URL"], "http://proxy.invalid:8080")


if __name__ == "__main__":
    unittest.main()
