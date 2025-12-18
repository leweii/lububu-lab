# Test Case - Case Generator UI Delta

## MODIFIED Requirements

### Requirement: Case Generator Modal UI
系统 SHALL 提供用户友好的测试用例生成界面，支持国际化。

#### Scenario: 显示用例裂变弹窗
- **WHEN** 用户打开用例裂变弹窗
- **THEN** 标题显示为当前语言的"用例裂变"
- **AND** 所有 UI 文本使用国际化

#### Scenario: 限制生成数量
- **GIVEN** 用户在配置生成数量
- **WHEN** 用户设置数量
- **THEN** 数量限制在 1-12 之间
- **AND** 显示建议提示"建议 5-10 个"
