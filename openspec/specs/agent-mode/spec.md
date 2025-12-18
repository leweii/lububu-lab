# agent-mode Specification

## Purpose
TBD - created by archiving change add-agent-mode. Update Purpose after archive.
## Requirements
### Requirement: Agent Chat Interface
系统 SHALL 提供独立的Agent对话界面，用户可以通过自然语言与Agent交互。

#### Scenario: 打开Agent对话窗口
- **WHEN** 用户点击导航栏的"Agent"入口
- **THEN** 系统显示Agent对话界面
- **AND** 界面包含对话历史列表、消息展示区、输入框

#### Scenario: 发送消息
- **WHEN** 用户在输入框输入文本并发送
- **THEN** 消息显示在对话区
- **AND** Agent开始处理并返回响应

#### Scenario: 显示执行结果
- **WHEN** Agent执行API调用或测试
- **THEN** 结果以结构化卡片形式展示
- **AND** 包含状态码、响应时间、响应体（可折叠）

### Requirement: Conversational Test Execution
系统 SHALL 支持通过对话执行已有的测试用例。

#### Scenario: 执行指定测试用例
- **WHEN** 用户输入"执行菜谱创建测试用例"
- **THEN** Agent识别意图并查找匹配的测试用例
- **AND** 执行测试并在对话中显示每步结果

#### Scenario: 执行测试套件
- **WHEN** 用户输入"运行所有菜谱相关的测试"
- **THEN** Agent根据标签或名称筛选匹配的用例
- **AND** 批量执行并汇总结果

#### Scenario: 用例不存在
- **WHEN** Agent无法找到匹配的测试用例
- **THEN** Agent回复"未找到匹配的测试用例"
- **AND** 建议可能的用例名称或创建新用例

### Requirement: Conversational API Invocation
系统 SHALL 支持通过对话直接调用API（基于已定义的Skill）。

#### Scenario: 直接调用API
- **WHEN** 用户输入"创建一个名为'红烧肉'的菜谱，价格45元"
- **THEN** Agent识别对应的Skill（create_recipe）
- **AND** 提取参数并发起API请求
- **AND** 在对话中展示请求和响应详情

#### Scenario: 查询API
- **WHEN** 用户输入"查询ID为123的菜谱"
- **THEN** Agent调用查询Skill
- **AND** 展示返回的菜谱信息

#### Scenario: 参数确认
- **WHEN** 用户提供的参数不完整
- **THEN** Agent询问缺失的必填参数
- **AND** 收集完整后再执行调用

#### Scenario: 调用失败处理
- **WHEN** API调用返回错误
- **THEN** Agent展示错误信息
- **AND** 使用LLM分析可能的原因

### Requirement: Conversational Test Case Creation
系统 SHALL 支持通过对话创建新的测试用例。

#### Scenario: 单步测试创建
- **WHEN** 用户输入"创建一个测试：验证创建菜谱返回201"
- **THEN** Agent生成测试用例结构
- **AND** 展示预览供用户确认

#### Scenario: 多步测试创建
- **WHEN** 用户输入"创建一个完整测试：先创建菜谱，然后查询确认，最后删除"
- **THEN** Agent生成包含三个步骤的测试用例
- **AND** 包含合适的断言和上下文传递

#### Scenario: 从对话历史创建
- **WHEN** 用户输入"把刚才的操作保存为测试用例"
- **THEN** Agent分析对话中的API调用历史
- **AND** 生成对应的测试用例

#### Scenario: 确认并保存
- **WHEN** 用户确认Agent生成的测试用例
- **THEN** 系统保存测试用例到数据库
- **AND** Agent回复"测试用例已保存"

### Requirement: Agent Session Management
系统 SHALL 管理Agent会话，支持历史查看和上下文保持。

#### Scenario: 创建新会话
- **WHEN** 用户点击"新对话"
- **THEN** 系统创建新的Agent会话
- **AND** 清空对话上下文

#### Scenario: 切换历史会话
- **WHEN** 用户从会话列表选择历史会话
- **THEN** 系统加载该会话的消息历史
- **AND** 恢复对话上下文

#### Scenario: 删除会话
- **WHEN** 用户删除某个会话
- **THEN** 系统删除会话及其所有消息
- **AND** 从列表中移除

### Requirement: Execution Context Management
系统 SHALL 在对话中维护执行上下文，支持跨消息的数据引用。

#### Scenario: 自动捕获结果
- **WHEN** Agent执行API调用成功
- **THEN** 响应数据自动存入当前会话上下文
- **AND** 后续消息可引用

#### Scenario: 引用上一步结果
- **WHEN** 用户输入"用上一步返回的id查询详情"
- **THEN** Agent从上下文获取id值
- **AND** 自动填入查询参数

#### Scenario: 显式变量设置
- **WHEN** 用户输入"记住这个菜谱ID为recipe_id"
- **THEN** Agent将指定值保存为命名变量
- **AND** 后续可通过名称引用

#### Scenario: 查看当前上下文
- **WHEN** 用户输入"显示当前上下文"
- **THEN** Agent展示所有已保存的变量和最近的响应数据

### Requirement: Quick Actions Integration
系统 SHALL 提供从其他界面快速进入Agent模式的入口。

#### Scenario: 从测试用例进入
- **WHEN** 用户在测试用例列表点击"在Agent中执行"
- **THEN** 系统打开Agent界面
- **AND** 自动发送"执行[用例名]"的消息

#### Scenario: 从Skill进入
- **WHEN** 用户在Skill列表点击"在Agent中调用"
- **THEN** 系统打开Agent界面
- **AND** 预填充该Skill的调用模板

#### Scenario: @mention引用
- **WHEN** 用户在Agent中输入"@菜谱创建测试"
- **THEN** 系统显示匹配的测试用例列表
- **AND** 用户可选择引用

