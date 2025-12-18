# Tasks: Smart Testing Features

## 1. 基础设施（Phase 1）

- [x] 1.1 扩展类型定义 (`app/src/shared/types/index.ts`)
  - TestCaseDefinition, TestStep, Assertion
  - ExecutionResult, StepResult, AssertionResult
  - GeneratedTestCase, CaseGenerationOptions
  - ToolDefinition, ToolCall, LLMToolCallResult

- [x] 1.2 创建TestCase Repository (`app/src/main/repositories/test-case-repository.ts`)
  - create, createMany, getById, list
  - update, delete, getBySkillId
  - getTags, searchByTags

- [x] 1.3 创建Execution Repository (`app/src/main/repositories/execution-repository.ts`)
  - create, update, getById
  - listByTestCase, getStats

## 2. Agent智能输入处理（Phase 2）

- [x] 2.1 实现JSON检测和解析 (`app/src/renderer/stores/useAgentStore.ts`)
  - detectAndParseInput函数
  - 支持纯JSON、混合模式、自然语言

- [x] 2.2 实现LLM Tool Calling (`app/src/main/services/llm/google-client.ts`)
  - completeWithTools方法
  - Gemini Function Calling集成

- [x] 2.3 新增IPC Handler (`app/src/main/ipc/llm-handlers.ts`)
  - llm:chatWithTools handler

- [x] 2.4 增强sendMessage流程 (`app/src/renderer/stores/useAgentStore.ts`)
  - JSON直接调用模式
  - LLM Tool Calling模式
  - 回退到简单分析模式

## 3. 测试用例管理（Phase 3）

- [x] 3.1 创建测试用例IPC Handlers (`app/src/main/ipc/test-case-handlers.ts`)
  - testcase:list, get, create, update, delete
  - testcase:importFile, importJSON, createMany
  - testcase:execute, executeBatch
  - testcase:generate, getTags

- [x] 3.2 创建执行引擎 (`app/src/main/services/execution/execution-engine.ts`)
  - execute: 执行单个测试用例
  - executeBatch: 批量执行（支持串行/并行）
  - validateAssertions: 断言验证
  - extractVariables: 变量提取

- [x] 3.3 创建测试用例Store (`app/src/renderer/stores/useTestCaseStore.ts`)
  - 状态管理：testCases, selectedTestCase, executionResults
  - Actions: CRUD, import, execute, generate

- [x] 3.4 创建UI组件
  - [x] TestCaseList.tsx - 列表、搜索、筛选
  - [x] TestCaseDetail.tsx - 详情、执行配置、结果
  - [x] TestCaseEditorModal.tsx - 创建/编辑用例

## 4. 模型用例裂变（Phase 4）

- [x] 4.1 设计生成Prompt (`app/src/main/services/testcase/prompts.ts`)
  - CASE_GENERATION_SYSTEM_PROMPT
  - CASE_GENERATION_USER_PROMPT
  - buildGenerationPrompt函数

- [x] 4.2 创建用例生成服务 (`app/src/main/services/testcase/case-generator.ts`)
  - generate方法
  - LLM响应解析

- [x] 4.3 创建Review UI (`app/src/renderer/components/testcase/CaseGeneratorModal.tsx`)
  - Skill选择
  - 生成配置（数量、测试重点）
  - 用例列表展示
  - 接受/拒绝/全部接受
  - 导入已选用例

## 5. 集成与测试

- [x] 5.1 注册IPC Handlers (`app/src/main/index.ts`)
- [x] 5.2 更新Preload API (`app/src/preload/index.ts`)
- [x] 5.3 更新TestCasesPage (`app/src/renderer/pages/TestCasesPage.tsx`)
- [x] 5.4 验证构建通过

## Completion Summary

所有任务已完成。功能实现概要：

### Agent智能输入处理
- 支持纯JSON直接调用：`{"skillName": "xxx", "parameters": {...}}`
- 支持混合模式：自然语言 + JSON块
- 支持纯自然语言：LLM分析并使用Tool Calling自动调用API

### 测试用例管理
- JSON格式导入/导出
- 按需执行单个或批量用例
- 支持串行和并行执行模式
- 断言验证和变量提取

### 模型用例裂变
- 基于Skill定义自动生成测试用例
- 覆盖正向、负向、边界、异常测试维度
- Review工作流：逐个或批量接受/拒绝
- 一键导入已审核用例
