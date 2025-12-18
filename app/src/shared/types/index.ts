import type { ApiCallResult, AgentIpcApi } from './agent'
import type { ApiDefinition, ApiSkeleton, ApiFilter, CategoryStats, ParseResult } from './api'

export * from './agent'
export * from './settings'
export * from './api'

// Re-export for inline usage
export type { ApiDefinition, ApiSkeleton, ApiFilter, CategoryStats, ParseResult }

// Legacy aliases (will be removed after full migration)
export type { SkillDefinition, SkillSkeleton, SkillFilter, SkillParameter } from './api'

// ============================================
// TestCase 业务类型（结构化）
// ============================================

// 断言类型
export type AssertionType = 'status_code' | 'equals' | 'contains' | 'exists' | 'matches'

// 断言定义
export interface Assertion {
  type: AssertionType
  field: string // 'status' 或 JSONPath (如 $.data.id)
  expected: unknown
}

// 断言结果
export interface AssertionResult {
  assertion: Assertion
  passed: boolean
  actual?: unknown
  error?: string
}

// 测试步骤
export interface TestStep {
  order: number
  apiId: string
  apiName: string
  description: string
  parameters: Record<string, unknown>
  assertions: Assertion[]
  extractVariables?: Record<string, string> // name -> jsonpath
}

// 步骤执行结果
export interface StepResult {
  stepIndex: number
  status: 'passed' | 'failed' | 'skipped'
  apiCall?: ApiCallResult
  assertions: AssertionResult[]
  extractedVariables?: Record<string, unknown>
  error?: string
  duration: number
}

// 结构化测试用例
export interface TestCaseDefinition {
  id: string
  name: string
  description: string | null
  steps: TestStep[]
  tags: string[]
  createdAt: number
  updatedAt: number
}

// 执行结果
export interface ExecutionResult {
  id: string
  testCaseId: string
  testCaseName: string
  environment: string
  status: 'pending' | 'running' | 'passed' | 'failed'
  steps: StepResult[]
  duration: number
  startedAt: number
  finishedAt: number | null
}

// 执行选项
export interface ExecutionOptions {
  baseUrl: string
  headers?: Record<string, string>
  timeout?: number
  stopOnFailure?: boolean
}

// 批量执行选项
export interface BatchExecutionOptions extends ExecutionOptions {
  mode: 'sequential' | 'parallel'
  concurrency?: number // 并行模式下的最大并发数
}

// 生成的测试用例（带裂变元数据）
export interface GeneratedTestCase extends TestCaseDefinition {
  category: 'positive' | 'boundary' | 'negative' | 'exception'
  priority: 'P0' | 'P1' | 'P2'
  rationale: string
  accepted?: boolean // Review 状态
}

// 用例生成选项
export interface CaseGenerationOptions {
  count: number
  focus?: 'positive' | 'negative' | 'boundary' | 'all'
  context?: string
}

// TestCase 筛选条件
export interface TestCaseFilter {
  search?: string
  tags?: string[]
  apiId?: string
}

// TestCase IPC API
export interface TestCaseIpcApi {
  // CRUD
  list: (filter?: TestCaseFilter) => Promise<TestCaseDefinition[]>
  get: (id: string) => Promise<TestCaseDefinition | null>
  create: (testCase: Omit<TestCaseDefinition, 'id' | 'createdAt' | 'updatedAt'>) => Promise<TestCaseDefinition>
  createMany: (testCases: Omit<TestCaseDefinition, 'id' | 'createdAt' | 'updatedAt'>[]) => Promise<number>
  update: (id: string, updates: Partial<TestCaseDefinition>) => Promise<boolean>
  delete: (id: string) => Promise<boolean>

  // 导入
  importFile: () => Promise<{ canceled: boolean; count?: number; error?: string }>
  importJSON: (content: string) => Promise<{ count: number; error?: string }>

  // 执行
  execute: (id: string, options: ExecutionOptions) => Promise<ExecutionResult>
  executeBatch: (ids: string[], options: BatchExecutionOptions) => Promise<ExecutionResult[]>

  // 裂变生成
  generate: (apiId: string, options: CaseGenerationOptions) => Promise<GeneratedTestCase[]>

  // 标签
  getTags: () => Promise<string[]>
}

// ============================================
// LLM Tool Calling 类型
// ============================================

export interface ToolParameter {
  type: 'string' | 'number' | 'boolean' | 'object' | 'array'
  description?: string
  enum?: string[]
  required?: boolean
}

export interface ToolDefinition {
  name: string
  description: string
  inputSchema: {
    type: 'object'
    properties: Record<string, ToolParameter>
    required?: string[]
  }
}

export interface ToolCall {
  id: string
  name: string
  arguments: Record<string, unknown>
}

export interface LLMToolCallResult {
  content?: string
  toolCalls?: ToolCall[]
  finishReason: 'stop' | 'tool_calls' | 'length' | 'error'
  error?: string
}

// MCP Configuration
export interface MCPConfig {
  baseUrl: string
  headers: Record<string, string>
  timeout: number
}

export interface MCPGenerateResult {
  success: boolean
  serverPath?: string
  configSnippet?: string
  toolCount?: number
  error?: string
}

// Pagination types
export interface PaginationParams {
  page: number
  pageSize: number
}

export interface PaginatedResult<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

// Execution filter options
export interface ExecutionFilter {
  status?: ('pending' | 'running' | 'passed' | 'failed')[]
  startDate?: number
  endDate?: number
  search?: string
  limit?: number
  // Pagination params
  page?: number
  pageSize?: number
}

// Execution statistics
export interface ExecutionStats {
  total: number
  passed: number
  failed: number
  running: number
  pending: number
}

// Execution IPC API
export interface ExecutionIpcApi {
  listRecent: (limit?: number) => Promise<ExecutionResult[]>
  listByFilter: (filter: ExecutionFilter) => Promise<ExecutionResult[]>
  listPaginated: (filter: ExecutionFilter) => Promise<PaginatedResult<ExecutionResult>>
  get: (id: string) => Promise<ExecutionResult | null>
  getStats: () => Promise<ExecutionStats>
  delete: (id: string) => Promise<boolean>
  deleteAll: () => Promise<number>
}

// IPC Channel types
export interface IpcApi {
  db: {
    query: <T = unknown>(sql: string, params?: unknown[]) => Promise<T[]>
    execute: (sql: string, params?: unknown[]) => Promise<{ changes: number; lastInsertRowid: number }>
    get: <T = unknown>(sql: string, params?: unknown[]) => Promise<T | undefined>
  }
  settings: {
    get: <T = unknown>(key: string) => Promise<T | null>
    set: (key: string, value: unknown) => Promise<void>
  }
  app: {
    getVersion: () => Promise<string>
    getPath: (name: 'home' | 'appData' | 'userData' | 'documents') => Promise<string>
  }
  window: {
    minimize: () => void
    maximize: () => void
    close: () => void
  }
  api: {
    list: (filter?: ApiFilter) => Promise<ApiDefinition[]>
    get: (id: string) => Promise<ApiDefinition | null>
    create: (skeleton: ApiSkeleton) => Promise<ApiDefinition>
    createMany: (skeletons: ApiSkeleton[]) => Promise<number>
    update: (id: string, updates: Partial<ApiDefinition>) => Promise<boolean>
    delete: (id: string) => Promise<boolean>
    getCategoryStats: () => Promise<CategoryStats[]>
    getCategories: () => Promise<string[]>
    count: () => Promise<number>
    importFile: () => Promise<{ canceled: boolean; filePath?: string; formatName?: string } & Partial<ParseResult>>
    parseCurl: (curlCommand: string) => Promise<ParseResult>
    parseContent: (content: string) => Promise<{ formatName: string } & ParseResult>
    test: (options: { baseUrl: string; method: string; endpoint: string; headers?: Record<string, string>; body?: string }) => Promise<{ success: boolean; response?: { status: number; statusText: string; body: string; duration: number }; error?: string }>
  }
  // Legacy alias - defined as separate interface to avoid contextBridge clone issues
  skill: {
    list: (filter?: ApiFilter) => Promise<ApiDefinition[]>
    get: (id: string) => Promise<ApiDefinition | null>
    create: (skeleton: ApiSkeleton) => Promise<ApiDefinition>
    createMany: (skeletons: ApiSkeleton[]) => Promise<number>
    update: (id: string, updates: Partial<ApiDefinition>) => Promise<boolean>
    delete: (id: string) => Promise<boolean>
    getCategoryStats: () => Promise<CategoryStats[]>
    getCategories: () => Promise<string[]>
    count: () => Promise<number>
    importFile: () => Promise<{ canceled: boolean; filePath?: string; formatName?: string } & Partial<ParseResult>>
    parseCurl: (curlCommand: string) => Promise<ParseResult>
    parseContent: (content: string) => Promise<{ formatName: string } & ParseResult>
    test: (options: { baseUrl: string; method: string; endpoint: string; headers?: Record<string, string>; body?: string }) => Promise<{ success: boolean; response?: { status: number; statusText: string; body: string; duration: number }; error?: string }>
  }
  mcp: {
    getConfig: () => Promise<MCPConfig>
    saveConfig: (config: Partial<MCPConfig>) => Promise<MCPConfig>
    generate: (config?: Partial<MCPConfig>) => Promise<MCPGenerateResult>
    getServerPath: () => Promise<string>
    openServerFolder: () => Promise<void>
  }
  llm: {
    chat: (messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>) => Promise<{ content: string; error?: string }>
    chatWithTools: (
      messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
      tools: ToolDefinition[]
    ) => Promise<LLMToolCallResult>
    validate: () => Promise<{ valid: boolean; error?: string }>
    listModels: () => Promise<{ models: string[]; error?: string }>
  }
  agent: AgentIpcApi
  testcase: TestCaseIpcApi
  execution: ExecutionIpcApi
}

// Database entity types
export interface Setting {
  key: string
  value: string
  updated_at: number
}

export interface ApiEntity {
  id: string
  name: string
  description: string | null
  category: string | null
  definition: string // JSON string
  created_at: number
  updated_at: number
}

// Legacy alias
export type Skill = ApiEntity

export interface TestCase {
  id: string
  name: string
  description: string | null
  steps: string // JSON string
  tags: string | null // JSON array string
  created_at: number
  updated_at: number
}

export interface Execution {
  id: string
  test_case_id: string
  environment: string
  status: 'pending' | 'running' | 'passed' | 'failed'
  result: string | null // JSON string
  started_at: number
  finished_at: number | null
}

// Global window type extension
declare global {
  interface Window {
    api: IpcApi
  }
}
