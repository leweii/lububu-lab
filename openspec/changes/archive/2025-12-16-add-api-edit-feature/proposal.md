# Proposal: Add API Edit Feature

## Summary
实现 API 库和 API 详情页面的编辑功能，允许用户修改已导入的 API 定义。

## Current State
- 后端已实现 `api:update` IPC handler
- Store 已有 `updateApi` 方法和 `editingApi` 状态
- UI 显示"编辑功能开发中"提示
- 缺少 API 编辑弹窗组件

## Solution
创建 `ApiEditorModal` 组件，支持编辑 API 的以下字段：
- **基本信息**: name, description, category
- **API 配置**: method, endpoint, headers
- **参数列表**: 添加/编辑/删除参数
- **响应配置**: successCodes, keyFields

## Scope
- **新建**: `ApiEditorModal.tsx` - 编辑弹窗组件
- **修改**: `ApisPage.tsx` - 集成编辑弹窗
- **修改**: `en.json`, `zh.json` - 添加 i18n keys

## Acceptance Criteria
- [ ] 点击编辑按钮打开编辑弹窗
- [ ] 可编辑 API 所有字段
- [ ] 保存后刷新列表
- [ ] 支持取消操作
- [ ] 表单验证（必填字段、格式校验）
