/**
 * Agent Mode Types
 * 交互式对话测试的类型定义
 */

// 消息角色
export type MessageRole = 'user' | 'assistant' | 'system'

// 消息类型
export type MessageType = 'text' | 'api_call' | 'test_execution' | 'test_case_created' | 'error' | 'context_info'

// API调用结果
export interface ApiCallResult {
  apiId: string
  apiName: string
  request: {
    method: string
    url: string
    headers?: Record<string, string>
    body?: unknown
  }
  response: {
    status: number
    statusText: string
    headers?: Record<string, string>
    body: unknown
    duration: number
  }
  success: boolean
}

// 测试执行结果
export interface TestExecutionResult {
  testCaseId: string
  testCaseName: string
  status: 'passed' | 'failed' | 'error'
  steps: {
    stepIndex: number
    description: string
    status: 'passed' | 'failed' | 'skipped'
    apiCall?: ApiCallResult
    assertions?: {
      expression: string
      passed: boolean
      expected?: unknown
      actual?: unknown
    }[]
    error?: string
  }[]
  duration: number
}

// 创建的测试用例
export interface CreatedTestCase {
  id: string
  name: string
  description: string
  stepsCount: number
}

// 消息内容
export interface MessageContent {
  text?: string
  apiCall?: ApiCallResult
  testExecution?: TestExecutionResult
  testCaseCreated?: CreatedTestCase
  error?: string
  contextVariables?: Record<string, unknown>
}

// Agent消息
export interface AgentMessage {
  id: string
  sessionId: string
  role: MessageRole
  type: MessageType
  content: MessageContent
  createdAt: number
}

// Agent会话
export interface AgentSession {
  id: string
  title: string
  createdAt: number
  updatedAt: number
}

// 执行上下文 - 存储跨消息的变量
export interface ExecutionContext {
  variables: Record<string, unknown>
  lastResponse?: unknown
  history: {
    messageId: string
    apiCall?: ApiCallResult
  }[]
}

// Agent意图类型
export type AgentIntent =
  | { type: 'execute_test'; testCaseName: string }
  | { type: 'execute_test_suite'; tags?: string[]; search?: string }
  | { type: 'call_api'; apiName: string; parameters: Record<string, unknown> }
  | { type: 'create_test_case'; description: string }
  | { type: 'save_as_test_case'; name?: string }
  | { type: 'show_context' }
  | { type: 'set_variable'; name: string; value: unknown }
  | { type: 'general_query'; query: string }
  | { type: 'unknown' }

// IPC API扩展
export interface AgentIpcApi {
  // 会话管理
  listSessions: () => Promise<AgentSession[]>
  getSession: (id: string) => Promise<AgentSession | null>
  createSession: (title?: string) => Promise<AgentSession>
  updateSession: (id: string, updates: Partial<Pick<AgentSession, 'title'>>) => Promise<boolean>
  deleteSession: (id: string) => Promise<boolean>

  // 消息管理
  getMessages: (sessionId: string) => Promise<AgentMessage[]>
  addMessage: (message: Omit<AgentMessage, 'id' | 'createdAt'>) => Promise<AgentMessage>
  deleteMessages: (sessionId: string) => Promise<boolean>

  // 上下文管理
  getContext: (sessionId: string) => Promise<ExecutionContext>
  updateContext: (sessionId: string, context: ExecutionContext) => Promise<boolean>

  // Agent核心功能
  sendMessage: (sessionId: string, message: string) => Promise<AgentMessage>
  callApi: (apiId: string, parameters: Record<string, unknown>, baseUrl: string) => Promise<ApiCallResult>
}
