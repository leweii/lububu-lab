/**
 * LLM Service Types
 */

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface LLMCompletionOptions {
  temperature?: number
  maxTokens?: number
  stopSequences?: string[]
}

export interface LLMCompletionResult {
  content: string
  finishReason: 'stop' | 'length' | 'error'
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
}

// ============================================
// Tool Calling Types
// ============================================

export interface LLMToolParameter {
  type: 'string' | 'number' | 'boolean' | 'object' | 'array' | 'integer'
  description?: string
  enum?: string[]
}

export interface LLMToolDefinition {
  name: string
  description: string
  parameters: {
    type: 'object'
    properties: Record<string, LLMToolParameter>
    required?: string[]
  }
}

export interface LLMToolCall {
  id: string
  name: string
  arguments: Record<string, unknown>
}

export interface LLMToolCallResult {
  content?: string
  toolCalls?: LLMToolCall[]
  finishReason: 'stop' | 'tool_calls' | 'length' | 'error'
  error?: string
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
}

export interface LLMClient {
  /**
   * Send a chat completion request
   */
  complete(messages: LLMMessage[], options?: LLMCompletionOptions): Promise<LLMCompletionResult>

  /**
   * Send a chat completion request with tools (function calling)
   */
  completeWithTools?(
    messages: LLMMessage[],
    tools: LLMToolDefinition[],
    options?: LLMCompletionOptions
  ): Promise<LLMToolCallResult>

  /**
   * Validate the API key/connection
   */
  validate(): Promise<boolean>

  /**
   * Get available models for this provider
   */
  getModels(): Promise<string[]>
}
