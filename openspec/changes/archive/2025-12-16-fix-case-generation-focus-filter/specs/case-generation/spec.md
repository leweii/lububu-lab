# case-generation (Delta)

## MODIFIED Requirements

### Requirement: Case Generation Service

系统 SHALL 在用户指定测试重点时，严格只返回匹配类型的测试用例。

#### Scenario: 严格过滤测试类型
- **WHEN** 用户选择特定测试重点（如 positive/negative/boundary）
- **THEN** 系统在 Prompt 中明确要求 LLM 只生成该类型的用例
- **AND** 系统过滤掉 LLM 返回的不匹配类型的用例
- **AND** 最终只返回符合所选类型的测试用例

#### Scenario: 全面覆盖不过滤
- **WHEN** 用户选择"全面覆盖"（all）
- **THEN** 系统不过滤任何类型
- **AND** 返回 LLM 生成的所有用例
