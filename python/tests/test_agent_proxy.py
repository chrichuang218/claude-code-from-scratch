import sys
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch

_PYTHON_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(_PYTHON_DIR))

from mini_claude.agent import Agent  # noqa: E402


class TestAgentProxy(unittest.IsolatedAsyncioTestCase):
    async def test_anthropic_client_receives_proxy_http_client(self):
        http_client = MagicMock()
        anthropic_client = MagicMock()
        anthropic_client.close = AsyncMock()

        with (
            patch("mini_claude.agent.httpx.AsyncClient", return_value=http_client) as http_ctor,
            patch("mini_claude.agent.anthropic.AsyncAnthropic", return_value=anthropic_client) as sdk_ctor,
        ):
            agent = Agent(
                api_key="test-key",
                anthropic_base_url="https://example.invalid/anthropic",
                proxy_url="http://proxy.invalid:8080",
            )
            http_ctor.assert_called_once_with(proxy="http://proxy.invalid:8080")
            self.assertIs(sdk_ctor.call_args.kwargs["http_client"], http_client)
            await agent.close()
            anthropic_client.close.assert_awaited_once()


if __name__ == "__main__":
    unittest.main()
