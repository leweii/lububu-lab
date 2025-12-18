# LLM Integration - Spec Delta

## MODIFIED Requirements

### Requirement: Multi-Provider Support
系统 SHALL 支持多个LLM服务提供商，包括Google AI。

#### Scenario: 配置OpenAI
- **WHEN** 用户选择OpenAI并输入API Key
- **THEN** 系统验证Key有效性
- **AND** 显示可用模型列表 (gpt-4o, gpt-4-turbo, gpt-3.5-turbo)

#### Scenario: 配置Anthropic Claude
- **WHEN** 用户选择Claude并输入API Key
- **THEN** 系统验证连接
- **AND** 显示可用模型列表 (claude-3-opus, claude-3-sonnet, claude-3-haiku)

#### Scenario: 配置Google AI (Gemini)
- **WHEN** 用户选择Google AI并输入API Key
- **THEN** 系统验证Key有效性
- **AND** 显示可用模型列表 (gemini-2.0-flash-exp, gemini-1.5-pro, gemini-1.5-flash)

#### Scenario: 配置本地模型（Ollama）
- **WHEN** 用户选择Ollama并输入服务地址
- **THEN** 系统检测可用模型
- **AND** 支持离线使用

#### Scenario: Provider切换
- **WHEN** 用户切换LLM Provider
- **THEN** 后续LLM调用使用新Provider
- **AND** 保持功能一致性

## ADDED Requirements

### Requirement: Dedicated LLM Configuration Tab
系统 SHALL 在设置页面提供独立的LLM配置标签页。

#### Scenario: 访问LLM配置
- **WHEN** 用户打开设置页面
- **THEN** 显示"LLM配置"标签页
- **AND** 标签页包含Provider选择、API Key输入、模型选择

#### Scenario: 动态模型列表
- **WHEN** 用户选择不同的LLM Provider
- **THEN** 模型下拉列表更新为该Provider支持的模型
- **AND** 默认选中推荐模型

#### Scenario: 自定义API端点
- **WHEN** 用户需要使用API代理或兼容端点
- **THEN** 可以输入自定义Base URL
- **AND** 系统使用自定义端点进行API调用

### Requirement: Google AI Integration
系统 SHALL 支持Google AI (Gemini) 模型调用。

#### Scenario: Gemini模型调用
- **WHEN** 配置Google AI并选择Gemini模型
- **THEN** 系统使用Google Generative AI API进行推理
- **AND** 支持文本生成和对话功能

#### Scenario: 验证Google AI连接
- **WHEN** 用户保存Google AI配置
- **THEN** 系统验证API Key有效性
- **AND** 显示验证结果（成功/失败）

#### Scenario: Gemini模型选项
- **GIVEN** 用户选择Google AI Provider
- **THEN** 可选模型包括:
  - gemini-2.0-flash-exp (推荐)
  - gemini-1.5-pro
  - gemini-1.5-flash
  - gemini-1.0-pro

### Requirement: Target System Dedicated Tab
系统 SHALL 在设置页面提供独立的目标系统配置标签页。

#### Scenario: 访问目标系统配置
- **WHEN** 用户打开设置页面
- **THEN** 显示"目标系统"标签页
- **AND** 标签页包含Base URL、默认Headers配置

#### Scenario: 测试连接
- **WHEN** 用户点击"测试连接"按钮
- **THEN** 系统向目标URL发送测试请求
- **AND** 显示连接状态结果
