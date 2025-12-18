# Test Case - LLM JSON Parsing Delta

## MODIFIED Requirements

### Requirement: LLM Test Case Generation Response Parsing
系统 SHALL 能够稳健地解析 LLM 返回的测试用例 JSON，处理常见的 LLM 输出问题。

#### Scenario: 解析有效 JSON 响应
- **GIVEN** LLM 返回有效的 JSON 格式测试用例
- **WHEN** 系统解析响应
- **THEN** 成功提取所有测试用例
- **AND** 参数值正确保留

#### Scenario: 解析包含 Markdown 代码块的响应
- **GIVEN** LLM 返回的 JSON 被包裹在 ```json ... ``` 代码块中
- **WHEN** 系统解析响应
- **THEN** 系统正确提取代码块中的 JSON
- **AND** 成功解析测试用例

#### Scenario: 处理 JavaScript 表达式
- **GIVEN** LLM 返回包含 JavaScript 表达式的响应（如 `"a".repeat(2000)`）
- **WHEN** 系统解析响应
- **THEN** 系统检测到无效的 JavaScript 表达式
- **AND** 将表达式替换为安全的占位值或截断的实际值
- **AND** 记录警告日志

#### Scenario: JSON 解析失败重试
- **GIVEN** 首次 JSON 解析失败
- **WHEN** 系统准备重试请求
- **THEN** 在 prompt 中包含具体的解析错误信息
- **AND** 提示 LLM 修正输出格式

#### Scenario: 多次解析失败
- **GIVEN** 多次重试后 JSON 解析仍失败
- **WHEN** 达到最大重试次数
- **THEN** 返回友好的错误信息
- **AND** 包含失败原因和建议
