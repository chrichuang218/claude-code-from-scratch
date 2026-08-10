import asyncio
import json
import os
import shutil
import tempfile
import unittest
from pathlib import Path

from mini_claude.mcp_client import McpManager
from mini_claude.prompt import load_claude_md
from mini_claude.subagent import get_available_agent_types, reset_agent_cache
from mini_claude.tools import load_permission_rules, reset_permission_cache


class MiniClaudeRootTest(unittest.TestCase):
    def test_all_extensions_use_only_project_mini_claude_root(self) -> None:
        original_cwd = Path.cwd()
        mcp_server_path = original_cwd.parent / "test" / "mcp-server.cjs"
        node = shutil.which("node")
        self.assertIsNotNone(node)
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            mini_root = root / ".mini-claude"
            legacy_root = root / ".claude"
            (mini_root / "rules").mkdir(parents=True)
            (mini_root / "agents").mkdir()
            (legacy_root / "rules").mkdir(parents=True)
            (legacy_root / "agents").mkdir()

            (mini_root / "rules" / "mini.md").write_text("MINI_RULE")
            (legacy_root / "rules" / "legacy.md").write_text("LEGACY_RULE")
            (mini_root / "agents" / "mini-agent.md").write_text(
                "---\nname: mini-agent\ndescription: mini\n---\nMINI_AGENT"
            )
            (legacy_root / "agents" / "legacy-agent.md").write_text(
                "---\nname: legacy-agent\ndescription: legacy\n---\nLEGACY_AGENT"
            )
            (mini_root / "settings.json").write_text(json.dumps({
                "permissions": {"allow": ["read_file"], "deny": []},
                "mcpServers": {"mini": {"command": node, "args": [str(mcp_server_path)]}},
            }))
            (legacy_root / "settings.json").write_text(json.dumps({
                "permissions": {"allow": [], "deny": ["run_shell"]},
                "mcpServers": {
                    "legacySettings": {"command": node, "args": [str(mcp_server_path)]}
                },
            }))
            (root / ".mcp.json").write_text(json.dumps({
                "mcpServers": {
                    "legacyMcp": {"command": node, "args": [str(mcp_server_path)]}
                },
            }))

            try:
                os.chdir(root)
                reset_agent_cache()
                reset_permission_cache()

                prompt = load_claude_md()
                self.assertIn("MINI_RULE", prompt)
                self.assertNotIn("LEGACY_RULE", prompt)

                agent_names = [agent["name"] for agent in get_available_agent_types()]
                self.assertIn("mini-agent", agent_names)
                self.assertNotIn("legacy-agent", agent_names)

                self.assertEqual(load_permission_rules(), {
                    "allow": [{"tool": "read_file", "pattern": None}],
                    "deny": [],
                })
                async def assert_mcp_config() -> None:
                    manager = McpManager()
                    await manager.load_and_connect()
                    try:
                        tool_names = [
                            tool["name"] for tool in manager.get_tool_definitions()
                        ]
                        self.assertTrue(any(
                            name.startswith("mcp__mini__") for name in tool_names
                        ))
                        self.assertFalse(any("legacy" in name for name in tool_names))
                    finally:
                        await manager.disconnect_all()

                asyncio.run(assert_mcp_config())
            finally:
                os.chdir(original_cwd)
                reset_agent_cache()
                reset_permission_cache()


if __name__ == "__main__":
    unittest.main()
