# Design: Smart Testing Features

## Context

本项目是一个LLM驱动的智能API自动化测试工具。需要增强以下三个核心能力：
1. Agent智能输入处理
2. 测试用例管理与执行
3. LLM驱动的用例裂变生成

约束条件：
- 基于Electron + React 18 + TypeScript技术栈
- 使用SQLite (better-sqlite3) 作为本地存储
- LLM集成使用Google AI (Gemini)
- 需要支持Function Calling / Tool Calling

## Goals / Non-Goals

### Goals
- 实现JSON自动检测和LLM Tool Calling
- 提供完整的测试用例CRUD和执行能力
- 支持串行和并行批量执行模式
- 实现高质量的LLM用例生成
- 提供友好的Review工作流

### Non-Goals
- 不支持分布式执行
- 不支持测试报告导出（后续迭代）
- 不支持用例版本控制

## Decisions

### Decision 1: 输入解析策略

**选择**: 三阶段解析策略
1. 纯JSON检测 → 直接执行
2. 混合模式检测 → 提取JSON后LLM分析
3. 自然语言 → LLM Tool Calling

**理由**:
- 减少不必要的LLM调用，提高响应速度
- 支持高级用户直接JSON调用
- 保持对自然语言的友好支持

**替代方案**:
- 全部走LLM：响应慢，成本高
- 仅支持JSON：用户体验差

### Decision 2: LLM Tool Calling实现

**选择**: 使用Gemini Function Calling API
- 将Skills转换为functionDeclarations格式
- 处理functionCall响应并执行对应Skill

**理由**:
- 原生支持，无需自定义解析
- 参数类型校验由LLM完成
- 支持多工具调用

### Decision 3: 执行引擎设计

**选择**: 独立ExecutionEngine类
- 单用例执行：execute()
- 批量执行：executeBatch() 支持mode参数
- 断言验证：validateAssertions()
- 变量提取：extractVariables()

**理由**:
- 职责单一，易于测试
- 支持串行和并行模式切换
- 可复用于不同场景

### Decision 4: 用例生成Prompt设计

**选择**: 结构化Prompt模板
- System Prompt: 角色定义 + 测试维度说明 + 断言指南
- User Prompt: API定义注入 + 生成要求 + 输出格式

**理由**:
- 明确角色提高生成质量
- 测试维度确保覆盖全面
- JSON格式要求便于解析

### Decision 5: Review工作流

**选择**: 三态审核模型
- undefined: 待审核（默认）
- true: 已接受
- false: 已拒绝

**理由**:
- 简单直观
- 支持批量操作
- 便于统计显示

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Renderer Process                       │
├─────────────────────────────────────────────────────────────┤
│  useAgentStore               useTestCaseStore                │
│  ┌─────────────┐            ┌─────────────────┐             │
│  │ sendMessage │            │ generateTestCases│             │
│  │ ├─ detectAndParseInput   │ executeTestCase  │             │
│  │ ├─ skillsToTools         │ executeBatch     │             │
│  │ └─ chatWithTools         │ importAccepted   │             │
│  └─────────────┘            └─────────────────┘             │
│                                                              │
│  Components                                                  │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────────┐  │
│  │TestCaseList │  │TestCaseDetail│  │CaseGeneratorModal  │  │
│  └─────────────┘  └──────────────┘  └────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │ IPC
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                         Main Process                          │
├─────────────────────────────────────────────────────────────┤
│  IPC Handlers                                                │
│  ┌─────────────────┐  ┌─────────────────────────────────┐   │
│  │llm-handlers     │  │test-case-handlers               │   │
│  │ chatWithTools   │  │ list, get, create, update       │   │
│  └─────────────────┘  │ execute, executeBatch, generate │   │
│                       └─────────────────────────────────┘   │
│                                                              │
│  Services                                                    │
│  ┌─────────────────┐  ┌─────────────────┐                   │
│  │GoogleAIClient   │  │ExecutionEngine  │                   │
│  │ completeWithTools  │ execute         │                   │
│  └─────────────────┘  │ executeBatch    │                   │
│                       │ validateAssertions                  │
│  ┌─────────────────┐  └─────────────────┘                   │
│  │CaseGenerator    │                                        │
│  │ generate        │                                        │
│  └─────────────────┘                                        │
│                                                              │
│  Repositories                                                │
│  ┌─────────────────┐  ┌─────────────────┐                   │
│  │TestCaseRepository│ │ExecutionRepository│                 │
│  └─────────────────┘  └─────────────────┘                   │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                         SQLite Database                       │
│  test_cases | executions | skills | ...                      │
└─────────────────────────────────────────────────────────────┘
```

## Data Flow

### Agent智能输入流程
```
用户输入 → detectAndParseInput()
    │
    ├─ json_direct → 匹配Skill → callSkill()
    │
    └─ natural_language/json_with_text
            │
            ▼
    skillsToTools() → chatWithTools()
            │
            ├─ toolCalls → 执行对应Skill
            │
            └─ content → 返回文本响应
```

### 用例执行流程
```
executeTestCase(id, options)
    │
    ▼
获取TestCase → 遍历steps
    │
    ├─ buildRequest() → HTTP调用
    │
    ├─ validateAssertions() → 断言验证
    │
    └─ extractVariables() → 变量提取
    │
    ▼
返回ExecutionResult
```

### 用例裂变流程
```
generateTestCases(skillId, options)
    │
    ▼
获取Skill定义 → buildGenerationPrompt()
    │
    ▼
LLM调用 → 解析响应 → GeneratedTestCase[]
    │
    ▼
用户Review (accept/reject) → importAcceptedCases()
    │
    ▼
批量创建TestCase
```

## Risks / Trade-offs

### Risk 1: LLM响应格式不稳定
- **风险**: LLM可能返回非JSON或格式不完整的响应
- **缓解**: 多层解析策略，支持markdown代码块提取，过滤无效用例

### Risk 2: Tool Calling不被支持
- **风险**: 某些LLM或模型版本不支持Function Calling
- **缓解**: 保留回退到简单意图分析的逻辑

### Risk 3: 并行执行资源竞争
- **风险**: 高并发可能导致目标服务压力过大
- **缓解**: 提供concurrency参数限制最大并发数

## Open Questions

1. 是否需要支持用例执行历史的持久化查询？
2. 生成的用例是否需要支持编辑后再导入？
3. 是否需要支持更多LLM供应商？
