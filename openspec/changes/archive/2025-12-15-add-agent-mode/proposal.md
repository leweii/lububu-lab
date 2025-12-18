# Change: Agent Mode - 交互式对话测试

## Why
当前系统通过GUI界面操作测试用例，但QA团队经常需要快速验证单个API或临时测试场景。Agent模式提供对话式交互体验，让用户能够：
- 通过自然语言直接执行测试
- 动态添加测试用例
- 实时调用API并查看结果

这种方式更灵活、更符合探索性测试的需求。

## What Changes

### 新增能力
- **Agent对话界面**: 独立的对话窗口，支持用户与AI Agent交互
- **对话式测试执行**: 通过自然语言描述触发测试用例执行
- **实时API调用**: 在对话中直接调用Skill对应的API
- **动态用例创建**: 通过对话输入测试场景，自动创建测试用例
- **上下文记忆**: Agent记住对话中的执行结果，支持多步骤测试

### 与现有功能的关系
- 复用现有的Skill定义和执行引擎
- 复用LLM Integration能力进行意图识别
- 测试用例可在Agent模式和传统GUI模式间共享

## Impact
- Affected specs: `llm-integration`, `test-execution`, `test-case`
- New spec: `agent-mode`
- Affected code:
  - 新增Agent对话组件
  - 扩展执行引擎支持对话上下文
  - 新增Agent会话存储
