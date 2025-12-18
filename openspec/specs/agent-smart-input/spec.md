# agent-smart-input Specification

## Purpose
TBD - created by archiving change add-smart-testing-features. Update Purpose after archive.
## Requirements
### Requirement: JSON Auto Detection

系统 SHALL 自动检测用户输入是否为有效JSON，并根据格式选择处理模式。

#### Scenario: Pure JSON Direct Call
- **WHEN** 用户输入以`{`开始并以`}`结束的有效JSON
- **AND** JSON包含`skillId`或`skillName`字段
- **THEN** 系统直接解析并执行对应Skill调用
- **AND** 显示"检测到JSON格式请求，直接调用 [SkillName]..."

#### Scenario: JSON with Code Block
- **WHEN** 用户输入包含markdown代码块 ` ```json ... ``` `
- **THEN** 系统提取代码块中的JSON
- **AND** 结合自然语言上下文进行LLM分析

#### Scenario: Inline JSON
- **WHEN** 用户输入包含内联JSON `{...}`
- **THEN** 系统尝试提取并解析JSON
- **AND** 使用LLM Tool Calling进行智能调用

#### Scenario: Natural Language
- **WHEN** 用户输入为纯自然语言
- **THEN** 系统使用LLM Tool Calling分析意图
- **AND** 将Skills作为tools提供给LLM选择

### Requirement: LLM Tool Calling

系统 SHALL 支持LLM Function Calling模式，将API库作为tools供LLM调用。

#### Scenario: Tool Calling Success
- **WHEN** LLM分析用户请求后返回tool_calls
- **THEN** 系统解析tool_calls中的函数名和参数
- **AND** 自动执行对应的Skill调用
- **AND** 显示"AI决定调用: [SkillName]"和参数详情

#### Scenario: No Tool Call Required
- **WHEN** LLM判断用户请求为普通对话
- **THEN** 系统返回LLM的文本响应
- **AND** 不执行任何API调用

#### Scenario: Tool Calling Fallback
- **WHEN** LLM Tool Calling失败
- **THEN** 系统回退到简单意图分析模式
- **AND** 尝试匹配Skill并执行

### Requirement: Skills to Tools Conversion

系统 SHALL 将Skill定义转换为LLM Tool格式。

#### Scenario: Convert Skill Parameters
- **WHEN** 系统准备Tool Calling请求
- **THEN** 将每个Skill的parameters转换为JSON Schema格式
- **AND** 保留参数名、类型、描述和required信息
- **AND** 在tool中保存原始skillId用于执行

#### Scenario: Tool Name Sanitization
- **WHEN** Skill ID包含非法字符
- **THEN** 系统替换为下划线以符合工具名规范
- **AND** 维护toolName到skillId的映射关系

