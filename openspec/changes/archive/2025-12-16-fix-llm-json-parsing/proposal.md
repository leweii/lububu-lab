# Proposal: Fix LLM JSON Parsing

## Summary
修复 LLM 测试用例生成时的 JSON 解析失败问题。当前 LLM 有时返回 JavaScript 表达式（如 `"a".repeat(2000)`）而不是有效的 JSON 值，导致解析失败。

## Problem
用户在使用"模型用例裂变"功能时遇到错误：
```
Failed to parse LLM response: Expected ',' or '}' after property value in JSON at position 3901
```

原因：LLM 返回了 JavaScript 代码 `"items": "a".repeat(2000)` 而不是有效 JSON `"items": "aaaa..."`。

## Solution
采用双重策略修复此问题：

1. **增强 Prompt** - 明确告知 LLM 只能输出纯 JSON 值，禁止任何代码或表达式
2. **增强解析器** - 在 JSON 解析前预处理，检测并移除/替换无效的 JavaScript 表达式

## Scope
- **文件**: `prompts.ts` - 增强 prompt 约束
- **文件**: `case-generator.ts` - 增强 parseJSONFromResponse 函数
- **测试**: 添加 JSON 解析失败场景的单元测试

## Acceptance Criteria
- [ ] Prompt 明确禁止 JavaScript 表达式
- [ ] 解析器能处理常见的 JavaScript 表达式（如 `.repeat()`, 字符串拼接等）
- [ ] 添加单元测试覆盖边界场景
- [ ] 解析失败时提供有用的错误信息

## Out of Scope
- 更换 LLM Provider（这是 prompt 工程问题）
- 修改测试用例数据结构
