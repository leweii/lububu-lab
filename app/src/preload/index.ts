import { contextBridge, ipcRenderer } from 'electron'

// Use alert for debugging since console might not show in DevTools
try {
  console.log('[Preload] =====================')
  console.log('[Preload] Loading preload script...')
  console.log('[Preload] contextBridge:', typeof contextBridge)
  console.log('[Preload] ipcRenderer:', typeof ipcRenderer)
} catch (e) {
  // Ignore console errors
}
import type {
  IpcApi,
  MCPConfig,
  MCPGenerateResult,
  AgentSession,
  AgentMessage,
  ExecutionContext,
  ApiCallResult,
  TestCaseDefinition,
  TestCaseFilter,
  ExecutionOptions,
  BatchExecutionOptions,
  ExecutionResult,
  ExecutionFilter,
  ExecutionStats,
  PaginatedResult,
  GeneratedTestCase,
  CaseGenerationOptions,
  ToolDefinition,
  LLMToolCallResult,
  ApiDefinition,
  ApiSkeleton,
  ApiFilter,
  CategoryStats,
  ParseResult,
} from '../shared/types'

const api: IpcApi = {
  db: {
    query: <T = unknown>(sql: string, params?: unknown[]) =>
      ipcRenderer.invoke('db:query', sql, params) as Promise<T[]>,
    execute: (sql: string, params?: unknown[]) =>
      ipcRenderer.invoke('db:execute', sql, params) as Promise<{ changes: number; lastInsertRowid: number }>,
    get: <T = unknown>(sql: string, params?: unknown[]) =>
      ipcRenderer.invoke('db:get', sql, params) as Promise<T | undefined>,
  },
  settings: {
    get: <T = unknown>(key: string) => ipcRenderer.invoke('settings:get', key) as Promise<T | null>,
    set: (key: string, value: unknown) => ipcRenderer.invoke('settings:set', key, value) as Promise<void>,
  },
  app: {
    getVersion: () => ipcRenderer.invoke('app:getVersion') as Promise<string>,
    getPath: (name: 'home' | 'appData' | 'userData' | 'documents') =>
      ipcRenderer.invoke('app:getPath', name) as Promise<string>,
  },
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
  },
  api: {
    list: (filter?: ApiFilter) =>
      ipcRenderer.invoke('api:list', filter) as Promise<ApiDefinition[]>,
    get: (id: string) =>
      ipcRenderer.invoke('api:get', id) as Promise<ApiDefinition | null>,
    create: (skeleton: ApiSkeleton) =>
      ipcRenderer.invoke('api:create', skeleton) as Promise<ApiDefinition>,
    createMany: (skeletons: ApiSkeleton[]) =>
      ipcRenderer.invoke('api:createMany', skeletons) as Promise<number>,
    update: (id: string, updates: Partial<ApiDefinition>) =>
      ipcRenderer.invoke('api:update', id, updates) as Promise<boolean>,
    delete: (id: string) =>
      ipcRenderer.invoke('api:delete', id) as Promise<boolean>,
    getCategoryStats: () =>
      ipcRenderer.invoke('api:getCategoryStats') as Promise<CategoryStats[]>,
    getCategories: () =>
      ipcRenderer.invoke('api:getCategories') as Promise<string[]>,
    count: () =>
      ipcRenderer.invoke('api:count') as Promise<number>,
    importFile: () =>
      ipcRenderer.invoke('api:importFile') as Promise<{ canceled: boolean; filePath?: string; formatName?: string } & Partial<ParseResult>>,
    parseCurl: (curlCommand: string) =>
      ipcRenderer.invoke('api:parseCurl', curlCommand) as Promise<ParseResult>,
    parseContent: (content: string) =>
      ipcRenderer.invoke('api:parseContent', content) as Promise<{ formatName: string } & ParseResult>,
    test: (options: { baseUrl: string; method: string; endpoint: string; headers?: Record<string, string>; body?: string }) =>
      ipcRenderer.invoke('api:test', options) as Promise<{ success: boolean; response?: { status: number; statusText: string; body: string; duration: number }; error?: string }>,
  },
  mcp: {
    getConfig: () =>
      ipcRenderer.invoke('mcp:getConfig') as Promise<MCPConfig>,
    saveConfig: (config: Partial<MCPConfig>) =>
      ipcRenderer.invoke('mcp:saveConfig', config) as Promise<MCPConfig>,
    generate: (config?: Partial<MCPConfig>) =>
      ipcRenderer.invoke('mcp:generate', config) as Promise<MCPGenerateResult>,
    getServerPath: () =>
      ipcRenderer.invoke('mcp:getServerPath') as Promise<string>,
    openServerFolder: () =>
      ipcRenderer.invoke('mcp:openServerFolder') as Promise<void>,
  },
  llm: {
    chat: (messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>) =>
      ipcRenderer.invoke('llm:chat', messages) as Promise<{ content: string; error?: string }>,
    chatWithTools: (
      messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
      tools: ToolDefinition[]
    ) => ipcRenderer.invoke('llm:chatWithTools', messages, tools) as Promise<LLMToolCallResult>,
    validate: () =>
      ipcRenderer.invoke('llm:validate') as Promise<{ valid: boolean; error?: string }>,
    listModels: () =>
      ipcRenderer.invoke('llm:listModels') as Promise<{ models: string[]; error?: string }>,
  },
  agent: {
    listSessions: () =>
      ipcRenderer.invoke('agent:listSessions') as Promise<AgentSession[]>,
    getSession: (id: string) =>
      ipcRenderer.invoke('agent:getSession', id) as Promise<AgentSession | null>,
    createSession: (title?: string) =>
      ipcRenderer.invoke('agent:createSession', title) as Promise<AgentSession>,
    updateSession: (id: string, updates: Partial<Pick<AgentSession, 'title'>>) =>
      ipcRenderer.invoke('agent:updateSession', id, updates) as Promise<boolean>,
    deleteSession: (id: string) =>
      ipcRenderer.invoke('agent:deleteSession', id) as Promise<boolean>,
    getMessages: (sessionId: string) =>
      ipcRenderer.invoke('agent:getMessages', sessionId) as Promise<AgentMessage[]>,
    addMessage: (message: Omit<AgentMessage, 'id' | 'createdAt'>) =>
      ipcRenderer.invoke('agent:addMessage', message) as Promise<AgentMessage>,
    deleteMessages: (sessionId: string) =>
      ipcRenderer.invoke('agent:deleteMessages', sessionId) as Promise<boolean>,
    getContext: (sessionId: string) =>
      ipcRenderer.invoke('agent:getContext', sessionId) as Promise<ExecutionContext>,
    updateContext: (sessionId: string, context: ExecutionContext) =>
      ipcRenderer.invoke('agent:updateContext', sessionId, context) as Promise<boolean>,
    sendMessage: (sessionId: string, message: string) =>
      ipcRenderer.invoke('agent:sendMessage', sessionId, message) as Promise<AgentMessage>,
    callApi: (apiId: string, parameters: Record<string, unknown>, baseUrl: string) =>
      ipcRenderer.invoke('agent:callApi', apiId, parameters, baseUrl) as Promise<ApiCallResult>,
  },
  testcase: {
    list: (filter?: TestCaseFilter) =>
      ipcRenderer.invoke('testcase:list', filter) as Promise<TestCaseDefinition[]>,
    get: (id: string) =>
      ipcRenderer.invoke('testcase:get', id) as Promise<TestCaseDefinition | null>,
    create: (testCase: Omit<TestCaseDefinition, 'id' | 'createdAt' | 'updatedAt'>) =>
      ipcRenderer.invoke('testcase:create', testCase) as Promise<TestCaseDefinition>,
    createMany: (testCases: Omit<TestCaseDefinition, 'id' | 'createdAt' | 'updatedAt'>[]) =>
      ipcRenderer.invoke('testcase:createMany', testCases) as Promise<number>,
    update: (id: string, updates: Partial<TestCaseDefinition>) =>
      ipcRenderer.invoke('testcase:update', id, updates) as Promise<boolean>,
    delete: (id: string) =>
      ipcRenderer.invoke('testcase:delete', id) as Promise<boolean>,
    importFile: () =>
      ipcRenderer.invoke('testcase:importFile') as Promise<{ canceled: boolean; count?: number; error?: string }>,
    importJSON: (content: string) =>
      ipcRenderer.invoke('testcase:importJSON', content) as Promise<{ count: number; error?: string }>,
    execute: (id: string, options: ExecutionOptions) =>
      ipcRenderer.invoke('testcase:execute', id, options) as Promise<ExecutionResult>,
    executeBatch: (ids: string[], options: BatchExecutionOptions) =>
      ipcRenderer.invoke('testcase:executeBatch', ids, options) as Promise<ExecutionResult[]>,
    generate: (apiId: string, options: CaseGenerationOptions) =>
      ipcRenderer.invoke('testcase:generate', apiId, options) as Promise<GeneratedTestCase[]>,
    getTags: () =>
      ipcRenderer.invoke('testcase:getTags') as Promise<string[]>,
  },
  execution: {
    listRecent: (limit?: number) =>
      ipcRenderer.invoke('execution:listRecent', limit) as Promise<ExecutionResult[]>,
    listByFilter: (filter: ExecutionFilter) =>
      ipcRenderer.invoke('execution:listByFilter', filter) as Promise<ExecutionResult[]>,
    listPaginated: (filter: ExecutionFilter) =>
      ipcRenderer.invoke('execution:listPaginated', filter) as Promise<PaginatedResult<ExecutionResult>>,
    get: (id: string) =>
      ipcRenderer.invoke('execution:get', id) as Promise<ExecutionResult | null>,
    getStats: () =>
      ipcRenderer.invoke('execution:getStats') as Promise<ExecutionStats>,
    delete: (id: string) =>
      ipcRenderer.invoke('execution:delete', id) as Promise<boolean>,
    deleteAll: () =>
      ipcRenderer.invoke('execution:deleteAll') as Promise<number>,
  },
  // Legacy alias for backward compatibility - create separate object to avoid clone issues
  skill: {
    list: (filter?: ApiFilter) =>
      ipcRenderer.invoke('api:list', filter) as Promise<ApiDefinition[]>,
    get: (id: string) =>
      ipcRenderer.invoke('api:get', id) as Promise<ApiDefinition | null>,
    create: (skeleton: ApiSkeleton) =>
      ipcRenderer.invoke('api:create', skeleton) as Promise<ApiDefinition>,
    createMany: (skeletons: ApiSkeleton[]) =>
      ipcRenderer.invoke('api:createMany', skeletons) as Promise<number>,
    update: (id: string, updates: Partial<ApiDefinition>) =>
      ipcRenderer.invoke('api:update', id, updates) as Promise<boolean>,
    delete: (id: string) =>
      ipcRenderer.invoke('api:delete', id) as Promise<boolean>,
    getCategoryStats: () =>
      ipcRenderer.invoke('api:getCategoryStats') as Promise<CategoryStats[]>,
    getCategories: () =>
      ipcRenderer.invoke('api:getCategories') as Promise<string[]>,
    count: () =>
      ipcRenderer.invoke('api:count') as Promise<number>,
    importFile: () =>
      ipcRenderer.invoke('api:importFile') as Promise<{ canceled: boolean; filePath?: string; formatName?: string } & Partial<ParseResult>>,
    parseCurl: (curlCommand: string) =>
      ipcRenderer.invoke('api:parseCurl', curlCommand) as Promise<ParseResult>,
    parseContent: (content: string) =>
      ipcRenderer.invoke('api:parseContent', content) as Promise<{ formatName: string } & ParseResult>,
    test: (options: { baseUrl: string; method: string; endpoint: string; headers?: Record<string, string>; body?: string }) =>
      ipcRenderer.invoke('api:test', options) as Promise<{ success: boolean; response?: { status: number; statusText: string; body: string; duration: number }; error?: string }>,
  },
}

console.log('[Preload] Exposing API to window...')

try {
  contextBridge.exposeInMainWorld('api', api)
  console.log('[Preload] Preload script loaded successfully')
} catch (error) {
  console.error('[Preload] Failed to expose API:', error)
}
