"""Filesystem paths owned by Mini Claude Code."""

from pathlib import Path


def get_mini_claude_root(cwd: Path | None = None) -> Path:
    return (cwd or Path.cwd()) / ".mini-claude"
