# Change: Add Smart Testing Features

## Why

QA团队需要更智能的API测试能力：
1. Agent输入框应能自动识别JSON格式，支持智能调用API
2. 测试用例管理需要结构化的导入、执行和结果追踪
3. 需要利用LLM自动裂变生成测试用例，提高测试覆盖率

## What Changes

### 功能一：Agent智能输入处理
- **NEW** JSON自动检测和解析
- **NEW** LLM Tool Calling支持（将Skills作为tools）
- **NEW** 混合模式支持（自然语言+JSON）
- **MODIFIED** sendMessage流程增强

### 功能二：测试用例导入与执行
- **NEW** TestCase Repository（CRUD、标签、筛选）
- **NEW** Execution Repository（执行历史追踪）
- **NEW** 执行引擎（支持串行/并行批量执行）
- **NEW** 测试用例UI组件（列表、详情、编辑器）
- **NEW** JSON格式导入/导出

### 功能三：模型用例裂变
- **NEW** LLM测试用例生成服务
- **NEW** 高质量测试用例生成Prompt
- **NEW** Review工作流（接受/拒绝/编辑）
- **NEW** 批量导入已审核用例

## Impact

### Affected Specs
- `specs/agent-mode/spec.md` - Agent交互增强
- `specs/test-case/spec.md` - 新增测试用例管理规范
- `specs/test-execution/spec.md` - 执行引擎规范

### Affected Code

#### 新建文件
```
app/src/main/repositories/test-case-repository.ts
app/src/main/repositories/execution-repository.ts
app/src/main/services/execution/execution-engine.ts
app/src/main/services/testcase/prompts.ts
app/src/main/services/testcase/case-generator.ts
app/src/main/ipc/test-case-handlers.ts
app/src/renderer/stores/useTestCaseStore.ts
app/src/renderer/components/testcase/TestCaseList.tsx
app/src/renderer/components/testcase/TestCaseDetail.tsx
app/src/renderer/components/testcase/CaseGeneratorModal.tsx
app/src/renderer/components/testcase/TestCaseEditorModal.tsx
app/src/renderer/components/testcase/index.ts
```

#### 修改文件
```
app/src/shared/types/index.ts - 类型定义扩展
app/src/renderer/stores/useAgentStore.ts - 智能输入处理
app/src/main/services/llm/google-client.ts - Tool Calling支持
app/src/main/services/llm/types.ts - Tool类型定义
app/src/main/ipc/llm-handlers.ts - chatWithTools handler
app/src/preload/index.ts - 新增IPC API
app/src/main/index.ts - 注册handlers
app/src/renderer/pages/TestCasesPage.tsx - 整合新组件
```

## Status

**IMPLEMENTED** - 所有功能已完成实现并通过构建验证
