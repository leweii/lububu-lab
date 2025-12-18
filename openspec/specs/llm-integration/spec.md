# LLM Integration

LLM服务集成能力，支持多Provider和智能辅助功能。

## Requirements

### Requirement: Multi-Provider Support
系统 SHALL 支持多个LLM服务提供商。

#### Scenario: 配置OpenAI
- **WHEN** 用户选择OpenAI并输入API Key
- **THEN** 系统验证Key有效性
- **AND** 显示可用模型列表

#### Scenario: 配置Anthropic Claude
- **WHEN** 用户选择Claude并输入API Key
- **THEN** 系统验证连接
- **AND** 使用Claude API进行推理

#### Scenario: 配置本地模型（Ollama）
- **WHEN** 用户选择Ollama并输入服务地址
- **THEN** 系统检测可用模型
- **AND** 支持离线使用

#### Scenario: Provider切换
- **WHEN** 用户切换LLM Provider
- **THEN** 后续LLM调用使用新Provider
- **AND** 保持功能一致性

### Requirement: API Key Security
系统 SHALL 安全存储LLM API密钥。

#### Scenario: 密钥加密存储
- **WHEN** 用户保存API Key
- **THEN** 系统使用本地加密存储
- **AND** Key不以明文形式存在

#### Scenario: 密钥不外传
- **WHEN** 系统调用LLM API
- **THEN** Key仅用于直接API调用
- **AND** 不发送到任何第三方服务

### Requirement: Step Parsing Intelligence
系统 SHALL 使用LLM智能解析测试步骤。

#### Scenario: 意图识别
- **WHEN** 执行自然语言步骤
- **THEN** LLM识别用户意图（创建、查询、更新、删除等）

#### Scenario: Skill匹配
- **WHEN** LLM识别到意图
- **THEN** 从可用Skills中选择最匹配的
- **AND** 返回匹配置信度

#### Scenario: 参数提取
- **WHEN** LLM匹配到Skill
- **THEN** 从自然语言中提取参数值
- **AND** 映射到Skill定义的参数

### Requirement: Assertion Generation
系统 SHALL 使用LLM生成断言逻辑。

#### Scenario: 自然语言断言解析
- **WHEN** 用户输入"验证菜谱创建成功"
- **THEN** LLM生成具体断言：
  - 状态码 = 201
  - response.id 存在

#### Scenario: 上下文感知断言
- **WHEN** 断言引用前序步骤
- **THEN** LLM理解上下文并生成正确断言

### Requirement: Test Case Generation Assistance
系统 SHALL 提供LLM辅助的测试用例生成。

#### Scenario: 根据Skill建议用例
- **WHEN** 用户选择Skill并请求生成用例
- **THEN** LLM根据Skill定义生成测试用例建议
- **AND** 包含正常流程和边界情况

#### Scenario: 根据描述生成用例
- **WHEN** 用户描述测试场景
- **THEN** LLM生成完整的测试用例
- **AND** 用户可编辑调整

### Requirement: Failure Analysis
系统 SHALL 使用LLM分析测试失败原因。

#### Scenario: 分析失败原因
- **WHEN** 测试步骤失败
- **THEN** LLM分析请求、响应和错误信息
- **AND** 提供可能的失败原因

#### Scenario: 建议修复方案
- **WHEN** LLM识别到常见问题
- **THEN** 提供修复建议
- **AND** 高亮可能的问题点

### Requirement: Rate Limiting and Cost Control
系统 SHALL 控制LLM API使用量。

#### Scenario: 请求速率限制
- **WHEN** LLM请求过于频繁
- **THEN** 系统自动排队等待

#### Scenario: Token使用统计
- **WHEN** 用户查看使用统计
- **THEN** 显示Token消耗量和估算成本

#### Scenario: 成本预警
- **WHEN** Token使用量接近设定阈值
- **THEN** 系统显示警告提示
