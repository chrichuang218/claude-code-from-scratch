#!/bin/bash
# 清理测试环境
# 用法: cd claude-code-from-scratch && bash test/cleanup.sh

set -e

echo "=== 清理测试环境 ==="

rm -f CLAUDE.md
if [ -f .mini-claude/.test-settings-created ]; then
    rm -f .mini-claude/settings.json .mini-claude/.test-settings-created
fi
rm -f test/quote-test.js
rm -rf test/tmp
rm -rf ~/.mini-claude/projects/*/memory/*
rm -rf ~/.mini-claude/tool-results/
rm -f /tmp/mini-claude-agent-test.txt
# 恢复 package.json（如果被测试修改）
git checkout package.json 2>/dev/null || true

echo "✓ 清理完成"
