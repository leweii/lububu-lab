# Test Case

测试用例的定义、编辑和管理能力。

## Requirements

### Requirement: Test Case Structure
系统 SHALL 支持结构化的测试用例定义，包含：
- `id`: 唯一标识符
- `name`: 用例名称
- `description`: 测试目的描述
- `preconditions`: 前置条件（可选的Skill调用）
- `steps`: 测试步骤列表
- `tags`: 标签用于分类筛选

#### Scenario: 创建测试用例
- **WHEN** 用户填写用例名称和至少一个步骤
- **THEN** 系统创建测试用例
- **AND** 用例出现在用例列表中

### Requirement: Natural Language Step Definition
系统 SHALL 支持使用自然语言描述测试步骤，由LLM解析为具体操作。

#### Scenario: 自然语言步骤
- **WHEN** 用户输入"创建一个名为'宫保鸡丁'的菜谱，价格38元"
- **THEN** 系统保存原始文本
- **AND** 执行时LLM将其映射到create_recipe Skill

#### Scenario: 引用前序结果
- **WHEN** 用户输入"用上一步返回的recipe_id查询菜谱详情"
- **THEN** 系统识别上下文引用
- **AND** 执行时自动传递前序步骤的输出

### Requirement: Structured Step Definition
系统 SHALL 支持结构化的步骤定义，直接指定Skill和参数。

#### Scenario: 结构化步骤
- **WHEN** 用户选择Skill并填写参数
- **THEN** 系统创建结构化步骤
- **AND** 显示参数表单

#### Scenario: 参数变量引用
- **WHEN** 用户在参数中输入`{{step1.response.id}}`
- **THEN** 系统识别为变量引用
- **AND** 执行时替换为实际值

### Requirement: Step Assertion Definition
系统 SHALL 支持为每个步骤定义断言条件。

#### Scenario: 状态码断言
- **WHEN** 用户添加断言"状态码等于200"
- **THEN** 执行时验证响应状态码

#### Scenario: 字段值断言
- **WHEN** 用户添加断言"response.name等于'宫保鸡丁'"
- **THEN** 执行时验证响应字段值

#### Scenario: 自然语言断言
- **WHEN** 用户输入"验证返回的菜谱名称正确"
- **THEN** LLM根据上下文生成具体断言逻辑

### Requirement: Test Case Duplicate and Template
系统 SHALL 支持复制用例和保存为模板。

#### Scenario: 复制用例
- **WHEN** 用户选择"复制用例"
- **THEN** 系统创建副本，名称添加"(副本)"后缀
- **AND** 用户可编辑副本

#### Scenario: 保存为模板
- **WHEN** 用户选择"保存为模板"
- **THEN** 用例保存到模板库
- **AND** 可从模板快速创建新用例

### Requirement: Test Suite Organization
系统 SHALL 支持将多个测试用例组织为测试套件。

#### Scenario: 创建测试套件
- **WHEN** 用户创建套件并添加用例
- **THEN** 套件显示包含的用例数量
- **AND** 可批量执行套件内所有用例

#### Scenario: 套件执行顺序
- **WHEN** 用户设置套件执行顺序
- **THEN** 用例按指定顺序依次执行
