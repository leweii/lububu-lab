# Proposal: Improve Case Generator UI

## Summary
改进测试用例生成功能的 UI/UX，包括图标大小、命名、数量限制和国际化支持。

## Changes

1. **图标大小** - API 详情面板中的"生成测试用例"按钮图标应更大更明显
2. **命名修改** - "模型用例裂变" → "用例裂变"（更简洁）
3. **数量限制** - 生成数量限制为 1-12 个（当前为 1-20）
4. **国际化** - 为测试用例生成功能添加完整的 i18n 支持

## Scope
- `CaseGeneratorModal.tsx` - UI 修改
- `ApiDetailPanel.tsx` - 按钮样式
- `locales/en.json` - 英文翻译
- `locales/zh.json` - 中文翻译

## Acceptance Criteria
- [ ] 生成按钮图标更大
- [ ] 弹窗标题改为"用例裂变"
- [ ] 生成数量最大值为 12
- [ ] 所有硬编码中文文本使用 i18n
