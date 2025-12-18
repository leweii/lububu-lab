# Skill Management - API Test Generation Delta

## ADDED Requirements

### Requirement: API Detail Test Generation Entry
系统 SHALL 在 API 详情面板中提供"生成测试用例"入口，允许用户基于当前 API 快速生成测试用例。

#### Scenario: 点击生成测试用例按钮
- **WHEN** 用户在 API 详情面板点击"生成测试用例"按钮
- **THEN** 系统打开用例裂变弹窗
- **AND** 当前 API 已自动选中
- **AND** 用户可直接配置生成参数

#### Scenario: 生成并导入测试用例
- **WHEN** 用户在弹窗中完成生成并选择接受的用例
- **THEN** 系统将用例导入到 TestCases 列表
- **AND** 显示导入成功提示
- **AND** 提供跳转到 TestCases 页面的选项
