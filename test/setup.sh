#!/bin/bash
# 测试环境一键配置脚本
# 用法: cd claude-code-from-scratch && bash test/setup.sh

set -e

echo "=== Mini Claude 测试环境配置 ==="

# 1. 在没有本地配置时创建 MCP-only 配置；绝不覆盖私人 settings.json
if [ ! -f .mini-claude/settings.json ]; then
mkdir -p .mini-claude
cat > .mini-claude/settings.json << 'EOF'
{
  "mcpServers": {
    "test": {
      "command": "node",
      "args": ["test/mcp-server.cjs"]
    }
  }
}
EOF
touch .mini-claude/.test-settings-created
echo "✓ 创建 .mini-claude/settings.json (MCP 测试服务器)"
else
echo "✓ 保留已有 .mini-claude/settings.json"
fi

# 2. 测试 skills、rules 和 reviewer agent 已随仓库提供
echo "✓ 使用 .mini-claude 中的测试 skills、rules 和 reviewer agent"

# 3. 创建测试用的 CLAUDE.md（含 @include）
cat > CLAUDE.md << 'EOF'
# Test Project Rules

@./.mini-claude/rules/chinese-greeting.md

This is a test project for mini-claude feature validation.
EOF
echo "✓ 创建 CLAUDE.md (含 @include 指令) 和 rules"

# 4. 创建大文件用于测试持久化
python3 -c "
lines = [f'Line {i}: Test data for persistence validation - padding text here.' for i in range(1000)]
open('test/large-file.txt', 'w').write(chr(10).join(lines))
"
echo "✓ 创建 test/large-file.txt (约 75KB, 用于测试大结果持久化)"

# 5. 创建引号测试文件（Test 13: 引号规范化）
cat > test/quote-test.js << 'EOF'
const greeting = "Hello World";
const name = 'Alice';
EOF
echo "✓ 创建 test/quote-test.js (引号规范化测试)"

# 6. 检查 .env
if [ -f .env ]; then
    echo "✓ .env 已存在"
else
    echo "⚠ 未找到 .env，请创建:"
    echo '  ANTHROPIC_API_KEY=your-key-here'
    echo '  ANTHROPIC_BASE_URL=https://aihubmix.com  # 可选'
fi

echo ""
echo "=== 配置完成！==="
echo ""
echo "启动 TS 版:  npm run build && node dist/cli.js --yolo"
echo "启动 PY 版:  python -m mini_claude --yolo"
echo ""
echo "测试完成后运行: bash test/cleanup.sh"
