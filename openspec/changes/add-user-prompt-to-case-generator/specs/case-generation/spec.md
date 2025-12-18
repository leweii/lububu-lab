## ADDED Requirements

### Requirement: User Prompt Input

系统 SHALL 允许用户输入自定义提示词来指导测试用例生成。

#### Scenario: 显示提示词输入框
- **WHEN** 用户打开用例生成 Modal
- **THEN** 在配置区域显示一个文本输入框
- **AND** 输入框带有占位文本引导用户输入
- **AND** 输入框支持多行输入

#### Scenario: 使用提示词生成
- **WHEN** 用户输入提示词并点击生成
- **THEN** 系统将提示词作为 context 参数传递给 LLM
- **AND** LLM 根据提示词内容调整生成的测试用例方向

#### Scenario: 空提示词生成
- **WHEN** 用户不输入提示词直接生成
- **THEN** 系统正常生成测试用例
- **AND** 使用默认的生成策略
