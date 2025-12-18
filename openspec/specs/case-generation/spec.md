# case-generation Specification

## Purpose
TBD - created by archiving change add-smart-testing-features. Update Purpose after archive.
## Requirements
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

