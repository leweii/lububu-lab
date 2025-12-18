# Tasks: Agent Mode 实现任务

## 1. Agent UI 组件
- [x] 1.1 创建Agent对话窗口组件 (`AgentChatView.tsx`)
- [x] 1.2 实现消息列表展示（用户消息、Agent响应、执行结果）
- [x] 1.3 实现消息输入框和发送功能
- [x] 1.4 添加执行结果的富文本展示（JSON高亮、状态码颜色）
- [x] 1.5 实现对话历史的左侧列表

## 2. Agent 会话管理
- [x] 2.1 设计Agent会话数据模型（`AgentSession`, `AgentMessage`）
- [x] 2.2 创建SQLite表存储会话历史
- [x] 2.3 实现会话CRUD操作的Repository
- [x] 2.4 实现Zustand store管理当前会话状态

## 3. Agent 核心逻辑
- [x] 3.1 实现Agent意图识别器（区分：执行测试、调用API、创建用例、查询信息）
- [x] 3.2 实现对话式测试执行器
- [x] 3.3 实现对话式API调用（基于Skill直接发起请求）
- [x] 3.4 实现对话式用例创建（从自然语言生成TestCase）
- [x] 3.5 实现上下文变量管理（跨消息的变量传递）

## 4. LLM Prompt 设计
- [x] 4.1 设计Agent系统提示词
- [x] 4.2 设计意图识别Prompt模板
- [x] 4.3 设计用例生成Prompt模板
- [x] 4.4 设计执行结果总结Prompt模板

## 5. 快捷操作集成
- [x] 5.1 实现从测试用例列表"在Agent中执行"快捷入口
- [x] 5.2 实现从Skill列表"在Agent中调用"快捷入口
- [x] 5.3 实现对话中引用现有用例的@mention功能

## 6. 测试
- [x] 6.1 Agent意图识别单元测试
- [x] 6.2 对话上下文管理单元测试
- [x] 6.3 Agent对话E2E测试
