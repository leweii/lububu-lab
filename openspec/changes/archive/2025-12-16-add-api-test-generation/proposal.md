# Proposal: Add API Test Generation

## Summary
在 API Library 详情面板中添加"生成测试用例"入口，用户可以直接基于当前查看的 API 定义，使用 LLM 生成测试用例（模型用例裂变）。

## Motivation
当前流程：
1. 用户在 API Library 查看 API 定义
2. 切换到 TestCases 页面
3. 打开用例裂变弹窗
4. 从下拉框选择目标 API
5. 配置生成参数并生成

优化后流程：
1. 用户在 API Library 查看 API 定义
2. 点击"生成测试用例"按钮
3. 直接进入配置界面（API 已预选）
4. 生成并导入测试用例

## Scope
- **UI 改动**：在 `ApiDetailPanel` 添加"生成测试用例"按钮
- **复用现有**：复用 `CaseGeneratorModal` 组件，添加 `preSelectedApiId` prop
- **状态管理**：无需新增 store，复用 `useTestCaseStore`

## Acceptance Criteria
- [ ] ApiDetailPanel 显示"生成测试用例"按钮（在"测试"按钮旁边）
- [ ] 点击按钮打开 CaseGeneratorModal，API 已预选
- [ ] 生成的测试用例成功导入到 TestCases 列表
- [ ] 导入后可选择自动跳转到 TestCases 页面

## Out of Scope
- 批量选择多个 API 生成测试用例（后续考虑）
- API 列表页的批量生成入口（后续考虑）

## Dependencies
- 现有 `CaseGeneratorModal` 组件
- 现有 `case-generator.ts` 服务（含验证和重试逻辑）
- 现有 `useTestCaseStore` 状态管理
