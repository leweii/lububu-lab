# case-generation (Delta)

## MODIFIED Requirements

### Requirement: Case Generation Service

系统 SHALL 提供基于LLM的测试用例生成服务，不对生成的参数进行 schema 校验。

#### Scenario: 无参数验证
- **WHEN** LLM 生成测试用例
- **THEN** 系统接受所有生成的参数
- **AND** 不验证参数是否在 API 定义中存在
- **AND** 不验证参数类型是否匹配
- **AND** 不验证必填参数是否存在

#### Scenario: 无重试机制
- **WHEN** LLM 返回测试用例
- **THEN** 系统不因参数问题重试生成
- **AND** 只在 JSON 解析失败时返回错误
