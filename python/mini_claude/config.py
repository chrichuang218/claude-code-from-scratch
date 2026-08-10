"""Project-local configuration shared with the TypeScript implementation."""

from __future__ import annotations

import json
import os
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from .paths import get_mini_claude_root


@dataclass(frozen=True)
class ProjectSettings:
    provider: str
    api_key: str
    base_url: str | None = None
    model: str | None = None
    proxy_url: str | None = None


def _optional_string(value: dict[str, Any], key: str) -> str | None:
    field = value.get(key)
    if field is None:
        return None
    if not isinstance(field, str):
        raise ValueError(f'Project setting "{key}" must be a string.')
    return field.strip() or None


def parse_project_settings(value: Any) -> ProjectSettings:
    if not isinstance(value, dict):
        raise ValueError("Project settings must be a JSON object.")

    provider = value.get("provider")
    if provider not in ("anthropic", "openai"):
        raise ValueError('Project setting "provider" must be "anthropic" or "openai".')

    api_key = _optional_string(value, "apiKey")
    if not api_key:
        raise ValueError('Project setting "apiKey" must be a non-empty string.')

    return ProjectSettings(
        provider=provider,
        api_key=api_key,
        base_url=_optional_string(value, "baseURL"),
        model=_optional_string(value, "model"),
        proxy_url=_optional_string(value, "proxyURL"),
    )


def load_project_settings(cwd: Path | None = None) -> ProjectSettings | None:
    settings_path = get_mini_claude_root(cwd) / "settings.json"
    if not settings_path.exists():
        return None

    try:
        value = json.loads(settings_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise ValueError(f"Cannot parse {settings_path}: {error}") from error

    if isinstance(value, dict) and "provider" not in value and "apiKey" not in value:
        return None

    try:
        return parse_project_settings(value)
    except ValueError as error:
        raise ValueError(f"Invalid {settings_path}: {error}") from error


def _set_or_delete_env(name: str, value: str | None) -> None:
    if value is None:
        os.environ.pop(name, None)
    else:
        os.environ[name] = value


def apply_project_settings(settings: ProjectSettings) -> None:
    if settings.provider == "anthropic":
        _set_or_delete_env("ANTHROPIC_API_KEY", settings.api_key)
        _set_or_delete_env("ANTHROPIC_BASE_URL", settings.base_url)
        os.environ.pop("OPENAI_API_KEY", None)
        os.environ.pop("OPENAI_BASE_URL", None)
    else:
        _set_or_delete_env("OPENAI_API_KEY", settings.api_key)
        _set_or_delete_env("OPENAI_BASE_URL", settings.base_url)
        os.environ.pop("ANTHROPIC_API_KEY", None)
        os.environ.pop("ANTHROPIC_BASE_URL", None)

    _set_or_delete_env("MINI_CLAUDE_MODEL", settings.model)
    _set_or_delete_env("MINI_CLAUDE_PROXY_URL", settings.proxy_url)
