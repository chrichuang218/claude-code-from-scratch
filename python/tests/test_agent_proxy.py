import asyncio
import unittest
from unittest.mock import AsyncMock, MagicMock, patch

from mini_claude.agent import Agent


class AgentProxyTest(unittest.TestCase):
    @patch("mini_claude.agent.anthropic.AsyncAnthropic")
    @patch("mini_claude.agent.httpx.AsyncClient")
    def test_anthropic_uses_project_proxy(self, async_http_client, async_anthropic) -> None:
        http_client = MagicMock()
        async_http_client.return_value = http_client

        Agent(
            model="test-model",
            api_key="test-key",
            anthropic_base_url="https://example.com/anthropic",
            proxy_url="http://proxy.example.com:8080",
            is_sub_agent=True,
        )

        async_http_client.assert_called_once_with(proxy="http://proxy.example.com:8080")
        async_anthropic.assert_called_once_with(
            api_key="test-key",
            base_url="https://example.com/anthropic",
            http_client=http_client,
        )

    @patch("mini_claude.agent.openai.AsyncOpenAI")
    @patch("mini_claude.agent.httpx.AsyncClient")
    def test_close_releases_openai_client(self, async_http_client, async_openai) -> None:
        async_http_client.return_value = MagicMock()
        sdk_client = MagicMock()
        sdk_client.close = AsyncMock()
        async_openai.return_value = sdk_client

        agent = Agent(
            model="test-model",
            api_key="test-key",
            api_base="https://example.com/v1",
            proxy_url="http://proxy.example.com:8080",
            is_sub_agent=True,
        )
        agent._mcp_manager.disconnect_all = AsyncMock()

        asyncio.run(agent.close())

        agent._mcp_manager.disconnect_all.assert_awaited_once()
        sdk_client.close.assert_awaited_once()


if __name__ == "__main__":
    unittest.main()
