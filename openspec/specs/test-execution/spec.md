# Test Execution

测试用例执行引擎的核心能力。

## Requirements

### Requirement: Execution Pipeline
系统 SHALL 实现完整的测试执行管道：解析 → Skill匹配 → 参数生成 → API调用 → 结果验证。

#### Scenario: 执行单个测试用例
- **WHEN** 用户点击"执行"按钮
- **THEN** 系统按顺序执行所有步骤
- **AND** 实时显示执行进度
- **AND** 完成后显示执行摘要

#### Scenario: 执行中断
- **WHEN** 某步骤执行失败
- **THEN** 系统记录失败信息
- **AND** 根据配置决定是否继续后续步骤

### Requirement: LLM Step Parsing
系统 SHALL 使用LLM解析自然语言步骤，识别意图并匹配Skill。

#### Scenario: 解析自然语言步骤
- **WHEN** 执行器遇到自然语言步骤
- **THEN** 调用LLM解析步骤意图
- **AND** 从可用Skills中匹配最合适的
- **AND** 提取参数值

#### Scenario: 无法匹配Skill
- **WHEN** LLM无法确定使用哪个Skill
- **THEN** 步骤标记为失败
- **AND** 错误信息提示"无法匹配Skill，请检查步骤描述或Skill定义"

#### Scenario: 多Skill匹配确认
- **WHEN** LLM识别出多个可能的Skill
- **THEN** 系统选择置信度最高的
- **AND** 在执行日志中记录匹配过程

### Requirement: Context Passing
系统 SHALL 支持步骤间的上下文数据传递。

#### Scenario: 自动捕获响应
- **WHEN** 步骤执行成功
- **THEN** 系统自动捕获响应数据
- **AND** 后续步骤可通过`{{stepN.response.field}}`引用

#### Scenario: 显式变量捕获
- **WHEN** 步骤定义了capture字段
- **THEN** 系统将指定字段保存为命名变量
- **AND** 后续可通过`{{变量名}}`引用

### Requirement: Assertion Engine
系统 SHALL 实现断言引擎，验证API响应是否符合预期。

#### Scenario: 内置断言类型
- **WHEN** 用户使用内置断言
- **THEN** 系统支持以下类型：
  - `equals`: 精确匹配
  - `contains`: 包含
  - `matches`: 正则匹配
  - `exists`: 字段存在
  - `type`: 类型检查

#### Scenario: LLM辅助断言
- **WHEN** 用户使用自然语言断言
- **THEN** LLM生成具体的断言逻辑
- **AND** 执行引擎验证

#### Scenario: 断言失败
- **WHEN** 断言验证失败
- **THEN** 系统记录期望值和实际值
- **AND** 高亮显示差异

### Requirement: Execution History
系统 SHALL 记录每次执行的完整历史。

#### Scenario: 保存执行记录
- **WHEN** 测试执行完成
- **THEN** 系统保存执行记录，包含：
  - 执行时间
  - 环境信息
  - 每步的请求/响应
  - 断言结果
  - 总体状态

#### Scenario: 查看历史记录
- **WHEN** 用户打开某用例的执行历史
- **THEN** 显示历史执行列表
- **AND** 可查看每次执行的详情

### Requirement: Execution Report
系统 SHALL 生成可导出的执行报告。

#### Scenario: 生成HTML报告
- **WHEN** 用户选择"导出HTML报告"
- **THEN** 系统生成格式化的HTML报告
- **AND** 包含执行摘要、步骤详情、失败截图

#### Scenario: 生成JSON报告
- **WHEN** 用户选择"导出JSON报告"
- **THEN** 系统生成结构化JSON数据
- **AND** 可用于CI/CD集成

### Requirement: Batch Execution
系统 SHALL 支持批量执行多个测试用例。

#### Scenario: 执行测试套件
- **WHEN** 用户执行测试套件
- **THEN** 系统依次执行套件内所有用例
- **AND** 显示整体进度和通过率

#### Scenario: 并行执行
- **WHEN** 用户启用并行执行
- **THEN** 系统同时执行多个独立用例
- **AND** 汇总所有结果
