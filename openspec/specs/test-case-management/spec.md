# test-case-management Specification

## Purpose
测试用例的完整生命周期管理，包括创建、导入、编辑、执行和结果验证。支持多步骤测试场景，步骤间通过变量传递数据。
## Requirements
### Requirement: Test Case Data Model

系统 SHALL 支持结构化的测试用例数据模型。

#### Scenario: Test Case Structure
- **WHEN** 创建或导入测试用例
- **THEN** 测试用例包含以下字段:
  - id: 唯一标识符
  - name: 用例名称
  - description: 用例描述
  - steps: 测试步骤数组
  - tags: 标签数组
  - createdAt/updatedAt: 时间戳

#### Scenario: Test Step Structure
- **WHEN** 定义测试步骤
- **THEN** 每个步骤包含:
  - order: 执行顺序
  - skillId: 关联的Skill ID
  - skillName: Skill名称
  - description: 步骤描述
  - parameters: 请求参数
  - assertions: 断言数组
  - extractVariables: 变量提取规则（可选）

#### Scenario: Assertion Structure
- **WHEN** 定义断言
- **THEN** 断言包含:
  - type: status_code | equals | contains | exists | matches
  - field: 字段路径（JSONPath或'status'）
  - expected: 期望值

### Requirement: Test Case Import

系统 SHALL 支持从JSON文件导入测试用例。

#### Scenario: Import Single Case
- **WHEN** 导入包含单个测试用例的JSON
- **THEN** 系统解析并创建测试用例
- **AND** 返回创建成功的用例

#### Scenario: Import Multiple Cases
- **WHEN** 导入包含测试用例数组的JSON
- **THEN** 系统批量创建所有用例
- **AND** 返回创建的用例数量

#### Scenario: Import from File Dialog
- **WHEN** 用户点击"导入"按钮
- **THEN** 系统打开文件选择对话框
- **AND** 筛选.json文件
- **AND** 解析并导入选中的文件

### Requirement: Test Case CRUD

系统 SHALL 支持测试用例的完整CRUD操作。

#### Scenario: Create Test Case
- **WHEN** 用户在编辑器中填写用例信息并保存
- **THEN** 系统创建新的测试用例
- **AND** 刷新用例列表

#### Scenario: Read Test Case
- **WHEN** 用户点击用例列表中的项目
- **THEN** 系统在详情面板显示用例信息
- **AND** 展示所有步骤和断言

#### Scenario: Update Test Case
- **WHEN** 用户编辑已有用例并保存
- **THEN** 系统更新用例信息
- **AND** 刷新详情视图

#### Scenario: Delete Test Case
- **WHEN** 用户在列表中删除用例
- **THEN** 系统删除用例
- **AND** 从列表中移除

### Requirement: Test Case Filtering

系统 SHALL 支持测试用例的搜索和筛选。

#### Scenario: Search by Name
- **WHEN** 用户在搜索框输入关键词
- **THEN** 系统按名称和描述筛选用例

#### Scenario: Filter by Tags
- **WHEN** 用户点击标签
- **THEN** 系统显示包含该标签的用例
- **AND** 支持多标签组合筛选

### Requirement: Test Case Execution

系统 SHALL 支持测试用例的执行。

#### Scenario: Execute Single Case
- **WHEN** 用户点击用例详情中的"执行"按钮
- **THEN** 系统按顺序执行所有步骤
- **AND** 验证每个步骤的断言
- **AND** 记录执行结果

#### Scenario: Execute with Config
- **WHEN** 用户配置执行参数
- **THEN** 系统使用配置的baseUrl
- **AND** 根据stopOnFailure决定失败时是否继续

#### Scenario: Execution Result Display
- **WHEN** 执行完成
- **THEN** 显示整体状态（通过/失败）
- **AND** 显示每个步骤的结果
- **AND** 显示断言验证详情
- **AND** 显示API请求和响应

### Requirement: Batch Execution

系统 SHALL 支持批量执行测试用例。

#### Scenario: Sequential Execution
- **WHEN** 用户选择串行模式批量执行
- **THEN** 系统按顺序依次执行每个用例
- **AND** 收集所有执行结果

#### Scenario: Parallel Execution
- **WHEN** 用户选择并行模式批量执行
- **THEN** 系统并发执行多个用例
- **AND** 可配置最大并发数
- **AND** 收集所有执行结果

### Requirement: Assertion Validation

系统 SHALL 支持多种断言类型的验证。

#### Scenario: Status Code Assertion
- **WHEN** 断言类型为status_code
- **THEN** 验证HTTP响应状态码是否匹配期望值

#### Scenario: Equals Assertion
- **WHEN** 断言类型为equals
- **THEN** 使用JSONPath提取响应字段
- **AND** 验证字段值与期望值相等

#### Scenario: Contains Assertion
- **WHEN** 断言类型为contains
- **THEN** 验证响应字段包含期望值

#### Scenario: Exists Assertion
- **WHEN** 断言类型为exists
- **THEN** 验证JSONPath路径存在且有值

#### Scenario: Matches Assertion
- **WHEN** 断言类型为matches
- **THEN** 验证响应字段匹配正则表达式

### Requirement: Variable Extraction

系统 SHALL 支持从响应中提取变量供后续步骤使用。

#### Scenario: Extract Variable
- **WHEN** 步骤定义了extractVariables
- **THEN** 系统使用JSONPath从响应中提取值
- **AND** 存储到执行上下文

#### Scenario: Use Extracted Variable
- **WHEN** 后续步骤参数包含`{{variableName}}`
- **THEN** 系统替换为之前提取的变量值

