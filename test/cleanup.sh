#!/bin/bash
# 清理测试环境
# 用法: cd claude-code-from-scratch && bash test/cleanup.sh

set -e

echo "=== 清理测试环境 ==="

node << 'EOF'
const fs = require("fs");
const path = ".mini-claude/settings.json";
if (fs.existsSync(path)) {
  const settings = JSON.parse(fs.readFileSync(path, "utf8"));
  delete settings.mcpServers;
  if (Object.keys(settings).length === 0) fs.rmSync(path);
  else fs.writeFileSync(path, JSON.stringify(settings, null, 2) + "\n");
}
EOF
rm -f CLAUDE.md
rm -rf .mini-claude/skills/user/greet .mini-claude/skills/project/commit
rm -rf .mini-claude/rules
rm -rf .mini-claude/agents
rm -f test/quote-test.js
rm -rf test/tmp
rm -rf ~/.mini-claude/projects/*/memory/*
rm -rf ~/.mini-claude/tool-results/
rm -f /tmp/mini-claude-agent-test.txt
# 恢复 package.json（如果被测试修改）
git checkout package.json 2>/dev/null || true

echo "✓ 清理完成"
