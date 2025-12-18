# Case Generation (模型用例裂变)

LLM驱动的测试用例自动生成能力，支持Review和编辑工作流。

## ADDED Requirements

### Requirement: Case Generation Service

系统 SHALL 提供基于LLM的测试用例生成服务。

#### Scenario: Generate from Skill
- **WHEN** 用户选择一个Skill并触发生成
- **THEN** 系统构建包含Skill定义的Prompt
- **AND** 调用LLM生成测试用例
- **AND** 解析LLM响应为结构化用例

#### Scenario: Generation Options
- **WHEN** 用户配置生成选项
- **THEN** 系统支持以下配置:
  - count: 生成数量（1-20，推荐5-10）
  - focus: 测试重点（all/positive/negative/boundary）

#### Scenario: Parse LLM Response
- **WHEN** 收到LLM响应
- **THEN** 系统从JSON或markdown代码块中提取用例数组
- **AND** 验证每个用例的结构完整性
- **AND** 过滤无效或不完整的用例

### Requirement: Generation Prompt Design

系统 SHALL 使用高质量的Prompt生成测试用例。

#### Scenario: System Prompt Role
- **WHEN** 构建生成请求
- **THEN** 系统提示设定角色为"资深API测试专家"
- **AND** 强调全面性、有效性和可操作性

#### Scenario: Test Dimensions Coverage
- **WHEN** 生成测试用例
- **THEN** Prompt指导LLM覆盖以下维度:
  - 正向测试 (P0): 常规有效参数，验证基本功能
  - 边界测试 (P1): 边界值、空值、最大/最小值
  - 负向测试 (P1): 无效参数、缺失必填项、格式错误
  - 异常测试 (P2): 特殊字符、超长输入、类型错误

#### Scenario: Skill Context Injection
- **WHEN** 构建用户Prompt
- **THEN** 注入完整的Skill定义:
  - API方法和端点
  - 参数列表（名称、类型、是否必填、描述）
  - 响应成功码和示例

#### Scenario: Output Format Specification
- **WHEN** 生成请求
- **THEN** Prompt要求LLM返回JSON格式:
  ```json
  {
    "testCases": [
      {
        "name": "用例名称",
        "description": "测试目的",
        "category": "positive|boundary|negative|exception",
        "priority": "P0|P1|P2",
        "steps": [...],
        "rationale": "为什么这个测试重要"
      }
    ]
  }
  ```

### Requirement: Generated Case Metadata

系统 SHALL 为生成的用例附加元数据。

#### Scenario: Category Assignment
- **WHEN** LLM生成用例
- **THEN** 每个用例包含category字段
- **AND** 值为positive/boundary/negative/exception之一

#### Scenario: Priority Assignment
- **WHEN** LLM生成用例
- **THEN** 每个用例包含priority字段
- **AND** 值为P0/P1/P2之一

#### Scenario: Rationale Explanation
- **WHEN** LLM生成用例
- **THEN** 每个用例包含rationale字段
- **AND** 解释该测试用例的重要性和目的

### Requirement: Review Workflow

系统 SHALL 支持用户审核生成的测试用例。

#### Scenario: Display Generated Cases
- **WHEN** 生成完成
- **THEN** 系统在Modal中显示生成的用例列表
- **AND** 每个用例显示名称、描述、分类、优先级和理由
- **AND** 支持展开查看步骤和断言详情

#### Scenario: Accept Case
- **WHEN** 用户点击用例的"接受"按钮
- **THEN** 系统标记该用例为accepted=true
- **AND** 用例卡片边框变为绿色

#### Scenario: Reject Case
- **WHEN** 用户点击用例的"拒绝"按钮
- **THEN** 系统标记该用例为accepted=false
- **AND** 用例卡片变为半透明
- **AND** 用例卡片边框变为红色

#### Scenario: Accept All
- **WHEN** 用户点击"全部接受"按钮
- **THEN** 系统将所有待审核用例标记为accepted=true

#### Scenario: Review Stats
- **WHEN** 用户查看Review界面
- **THEN** 显示统计信息:
  - 已接受数量（绿色标签）
  - 已拒绝数量（红色标签）
  - 待审核数量（灰色标签）

### Requirement: Import Accepted Cases

系统 SHALL 支持将审核通过的用例导入系统。

#### Scenario: Import Accepted
- **WHEN** 用户点击"导入已选"按钮
- **THEN** 系统筛选accepted=true的用例
- **AND** 批量创建测试用例
- **AND** 显示导入成功的数量

#### Scenario: No Accepted Cases
- **WHEN** 用户未接受任何用例就点击导入
- **THEN** 系统显示警告"请先选择要导入的测试用例"
- **AND** 不执行导入操作

#### Scenario: Clear After Import
- **WHEN** 导入成功
- **THEN** 系统清空生成的用例列表
- **AND** 关闭生成Modal
- **AND** 刷新测试用例列表

### Requirement: Generator UI

系统 SHALL 提供用户友好的生成界面。

#### Scenario: Skill Selection
- **WHEN** 用户打开生成Modal
- **THEN** 显示Skill选择下拉框
- **AND** 支持搜索Skill
- **AND** 显示Skill的方法、名称和端点

#### Scenario: Selected Skill Preview
- **WHEN** 用户选择Skill
- **THEN** 显示Skill详情卡片
- **AND** 包含API方法、端点、描述
- **AND** 显示参数数量和必填参数数量

#### Scenario: Generation Progress
- **WHEN** 生成进行中
- **THEN** 显示加载动画
- **AND** 显示"正在使用 AI 生成测试用例..."提示

#### Scenario: Empty Result
- **WHEN** 生成未产生任何用例
- **THEN** 显示空状态提示"未生成任何测试用例"

## Core Prompt (模型用例裂变核心Prompt)

### System Prompt
```
你是一位资深的API测试专家，拥有10年以上的测试设计经验。
你的核心能力是基于API定义设计全面、有效、可执行的测试用例。

设计原则：
1. 全面性：覆盖正向、负向、边界、异常所有测试维度
2. 可执行性：每个用例必须可以直接执行，参数值必须具体
3. 独立性：每个用例应该独立运行，不依赖其他用例的执行顺序
4. 可追溯性：每个用例都要说明测试目的和预期结果

测试维度说明：
- positive (正向测试): 使用有效参数验证正常功能，优先级P0
- boundary (边界测试): 测试边界值、空值、极值情况，优先级P1
- negative (负向测试): 使用无效参数验证错误处理，优先级P1
- exception (异常测试): 测试异常情况如特殊字符、超长输入，优先级P2

断言设计指南：
- status_code: 验证HTTP状态码
- equals: 验证响应字段精确匹配
- contains: 验证响应字段包含某值
- exists: 验证字段存在
- matches: 验证字段匹配正则表达式
```

### User Prompt Template
```
请基于以下API定义生成 {{count}} 个测试用例。

## API定义
- 名称: {{skillName}}
- 描述: {{skillDescription}}
- 方法: {{method}}
- 端点: {{endpoint}}

## 参数列表
{{#each parameters}}
- {{name}} ({{type}}, {{#if required}}必填{{else}}可选{{/if}}): {{description}}
{{/each}}

## 响应
- 成功状态码: {{successCodes}}

## 生成要求
1. 生成 {{count}} 个测试用例
2. {{#if focus}}重点覆盖{{focus}}测试{{else}}均衡覆盖所有测试维度{{/if}}
3. 每个参数至少覆盖一个有效值和一个边界/无效值
4. 必填参数要测试缺失情况
5. 用例名称要简洁明了，能清晰表达测试目的

请严格按照以下JSON格式输出：
{
  "testCases": [
    {
      "name": "简洁的测试用例名称",
      "description": "测试目的和预期结果",
      "category": "positive|boundary|negative|exception",
      "priority": "P0|P1|P2",
      "steps": [{
        "skillId": "{{skillId}}",
        "skillName": "{{skillName}}",
        "description": "步骤描述",
        "parameters": { /* 具体参数值 */ },
        "assertions": [{
          "type": "status_code|equals|contains|exists|matches",
          "field": "status 或 JSONPath",
          "expected": "期望值"
        }]
      }],
      "rationale": "这个测试用例的重要性说明"
    }
  ]
}
```
