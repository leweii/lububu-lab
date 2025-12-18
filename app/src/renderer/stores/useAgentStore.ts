import { create } from 'zustand'
import type {
  AgentSession,
  AgentMessage,
  ExecutionContext,
  ApiCallResult,
  MessageContent,
} from '../../shared/types/agent'
import type { ApiDefinition } from '../../shared/types/api'
import type { TargetSystemConfig } from '../../shared/types/settings'
import type { ToolDefinition } from '../../shared/types'

// ============================================
// 输入解析相关类型和函数
// ============================================

interface ParsedInput {
  type: 'json_direct' | 'json_with_text' | 'natural_language'
  // Direct JSON call data
  directCall?: {
    apiId?: string
    apiName?: string
    parameters: Record<string, unknown>
  }
  // Raw text (for LLM analysis)
  rawText: string
}

/**
 * Detect and parse user input
 * Supports three modes:
 * 1. Pure JSON: {"apiName": "xxx", "parameters": {...}}
 * 2. Mixed mode: natural language + JSON block
 * 3. Pure natural language
 */
function detectAndParseInput(text: string): ParsedInput {
  const trimmed = text.trim()

  // Try to parse pure JSON
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed)
      // Check if it contains API call info
      if (parsed.apiId || parsed.apiName || parsed.api) {
        return {
          type: 'json_direct',
          directCall: {
            apiId: parsed.apiId || parsed.api?.id,
            apiName: parsed.apiName || parsed.api?.name || parsed.name,
            parameters: parsed.parameters || parsed.params || parsed.data || {},
          },
          rawText: trimmed,
        }
      }
      // Is JSON but not API call format, user might want to pass parameters
      return {
        type: 'json_with_text',
        directCall: {
          parameters: parsed,
        },
        rawText: trimmed,
      }
    } catch {
      // Not valid JSON, continue checking mixed mode
    }
  }

  // Try to extract JSON block from text
  const jsonMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[1])
      return {
        type: 'json_with_text',
        directCall: {
          apiId: parsed.apiId,
          apiName: parsed.apiName || parsed.name,
          parameters: parsed.parameters || parsed.params || parsed,
        },
        rawText: trimmed,
      }
    } catch {
      // JSON block parse failed
    }
  }

  // Try to extract inline JSON
  const inlineJsonMatch = trimmed.match(/\{[\s\S]*\}/)
  if (inlineJsonMatch) {
    try {
      const parsed = JSON.parse(inlineJsonMatch[0])
      return {
        type: 'json_with_text',
        directCall: {
          apiId: parsed.apiId,
          apiName: parsed.apiName,
          parameters: parsed.parameters || parsed,
        },
        rawText: trimmed,
      }
    } catch {
      // Not valid JSON
    }
  }

  // Pure natural language
  return {
    type: 'natural_language',
    rawText: trimmed,
  }
}

/**
 * Convert APIs to LLM Tool Calling format
 */
function apisToTools(apis: ApiDefinition[]): ToolDefinition[] {
  return apis.map((apiDef) => ({
    name: apiDef.id.replace(/[^a-zA-Z0-9_-]/g, '_'), // Ensure valid tool name
    description: `${apiDef.name}: ${apiDef.description || ''}\nAPI: ${apiDef.api.method} ${apiDef.api.endpoint}`,
    inputSchema: {
      type: 'object' as const,
      properties: apiDef.parameters.reduce(
        (acc, param) => {
          acc[param.name] = {
            type: param.type as 'string' | 'number' | 'boolean' | 'object' | 'array',
            description: param.description || `${param.name} (${param.in})`,
          }
          return acc
        },
        {} as Record<string, { type: 'string' | 'number' | 'boolean' | 'object' | 'array'; description: string }>
      ),
      required: apiDef.parameters.filter((p) => p.required).map((p) => p.name),
    },
  }))
}

interface AgentState {
  // Session list
  sessions: AgentSession[]
  // Current session
  currentSession: AgentSession | null
  // Messages for current session
  messages: AgentMessage[]
  // Context for current session
  context: ExecutionContext
  // Loading state
  loading: boolean
  // Sending state
  sending: boolean
  // Error message
  error: string | null
  // Pending message (for navigation from other pages)
  pendingMessage: string | null

  // Actions
  loadSessions: () => Promise<void>
  createSession: (title?: string) => Promise<AgentSession>
  selectSession: (sessionId: string) => Promise<void>
  deleteSession: (sessionId: string) => Promise<void>
  updateSessionTitle: (sessionId: string, title: string) => Promise<void>
  sendMessage: (text: string) => Promise<void>
  addAssistantMessage: (type: AgentMessage['type'], content: MessageContent) => Promise<AgentMessage>
  callApi: (apiId: string, parameters: Record<string, unknown>, baseUrl: string) => Promise<ApiCallResult>
  setContextVariable: (name: string, value: unknown) => void
  clearError: () => void
  // 设置待发送消息 (从其他页面跳转时使用)
  setPendingMessage: (message: string | null) => void
  // 消费待发送消息
  consumePendingMessage: () => string | null
}

const initialContext: ExecutionContext = {
  variables: {},
  history: [],
}

// LLM intent result type
interface LLMIntentResult {
  type: 'api_call' | 'chat' | 'unknown'
  apiId?: string
  parameters?: Record<string, unknown>
  response?: string
  error?: string
}

// Analyze user intent with LLM
async function analyzeIntentWithLLM(
  userMessage: string,
  apis: ApiDefinition[],
  context: ExecutionContext
): Promise<LLMIntentResult> {
  // Build API list description
  const apisDescription = apis
    .map((s) => {
      const params = s.parameters
        .map((p) => `${p.name}${p.required ? '(required)' : '(optional)'}: ${p.description || p.type}`)
        .join(', ')
      return `- ID: ${s.id}\n  Name: ${s.name}\n  Description: ${s.description}\n  Method: ${s.api.method} ${s.api.endpoint}\n  Parameters: ${params || 'none'}`
    })
    .join('\n\n')

  // Build context info
  const contextInfo = context.lastResponse
    ? `Last API call result: ${JSON.stringify(context.lastResponse)}`
    : ''

  const systemPrompt = `You are an API testing assistant. Your task is to analyze user intent and determine if an API call is needed, and if so, select the appropriate API and extract parameters.

Available APIs:
${apisDescription}

${contextInfo}

Please analyze the user request and return a JSON response:
1. If user wants to call an API, return:
   {"type": "api_call", "apiId": "the API ID", "parameters": {extracted parameters object}}
2. If user is just having a conversation or greeting, return:
   {"type": "chat", "response": "your reply"}
3. If cannot understand, return:
   {"type": "unknown"}

Notes:
- Only return JSON, no other content
- Parameter names must match exactly with API definition
- If user mentions "previous result", use the context data`

  try {
    const result = await window.api.llm.chat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userMessage },
    ])

    if (result.error) {
      return { type: 'unknown', error: result.error }
    }

    // Parse LLM response
    try {
      // Extract JSON part (handle possible markdown code blocks)
      let jsonStr = result.content.trim()
      const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
      if (jsonMatch) {
        jsonStr = jsonMatch[1]
      }

      const parsed = JSON.parse(jsonStr) as LLMIntentResult
      return parsed
    } catch {
      // Parse failed, return original response as chat
      return { type: 'chat', response: result.content }
    }
  } catch (error) {
    return {
      type: 'unknown',
      error: error instanceof Error ? error.message : 'LLM call failed',
    }
  }
}

export const useAgentStore = create<AgentState>((set, get) => ({
  sessions: [],
  currentSession: null,
  messages: [],
  context: initialContext,
  loading: false,
  sending: false,
  error: null,
  pendingMessage: null,

  loadSessions: async () => {
    set({ loading: true, error: null })
    try {
      const sessions = await window.api.agent.listSessions()
      set({ sessions, loading: false })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to load sessions',
        loading: false,
      })
    }
  },

  createSession: async (title?: string) => {
    console.log('[useAgentStore] createSession called, title:', title)
    console.log('[useAgentStore] window.api:', typeof window.api)
    console.log('[useAgentStore] window.api.agent:', typeof window.api?.agent)
    console.log('[useAgentStore] window.api.agent.createSession:', typeof window.api?.agent?.createSession)
    set({ loading: true, error: null })
    try {
      console.log('[useAgentStore] Calling window.api.agent.createSession...')
      const session = await window.api.agent.createSession(title)
      console.log('[useAgentStore] Got session:', session)
      const { sessions } = get()
      set({
        sessions: [session, ...sessions],
        currentSession: session,
        messages: [],
        context: initialContext,
        loading: false,
      })
      return session
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to create session',
        loading: false,
      })
      throw error
    }
  },

  selectSession: async (sessionId: string) => {
    set({ loading: true, error: null })
    try {
      const [session, messages, context] = await Promise.all([
        window.api.agent.getSession(sessionId),
        window.api.agent.getMessages(sessionId),
        window.api.agent.getContext(sessionId),
      ])

      if (!session) {
        throw new Error('Session not found')
      }

      set({
        currentSession: session,
        messages,
        context,
        loading: false,
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to load session',
        loading: false,
      })
    }
  },

  deleteSession: async (sessionId: string) => {
    try {
      await window.api.agent.deleteSession(sessionId)
      const { sessions, currentSession } = get()
      const newSessions = sessions.filter((s) => s.id !== sessionId)
      set({
        sessions: newSessions,
        currentSession: currentSession?.id === sessionId ? null : currentSession,
        messages: currentSession?.id === sessionId ? [] : get().messages,
        context: currentSession?.id === sessionId ? initialContext : get().context,
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to delete session',
      })
    }
  },

  updateSessionTitle: async (sessionId: string, title: string) => {
    try {
      await window.api.agent.updateSession(sessionId, { title })
      const { sessions, currentSession } = get()
      set({
        sessions: sessions.map((s) => (s.id === sessionId ? { ...s, title } : s)),
        currentSession:
          currentSession?.id === sessionId ? { ...currentSession, title } : currentSession,
      })
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to update session',
      })
    }
  },

  sendMessage: async (text: string) => {
    const { currentSession, messages, context, addAssistantMessage, callApi } = get()
    if (!currentSession) {
      set({ error: 'Please select or create a session first' })
      return
    }

    set({ sending: true, error: null })
    try {
      // Add user message
      const userMessage = await window.api.agent.addMessage({
        sessionId: currentSession.id,
        role: 'user',
        type: 'text',
        content: { text },
      })

      set({ messages: [...messages, userMessage] })

      // Simple intent handling - handle show context request
      const lowerText = text.toLowerCase()
      if (lowerText.includes('show') && (lowerText.includes('context') || lowerText.includes('variables'))) {
        await addAssistantMessage('context_info', {
          text: 'Current context variables:',
          contextVariables: context.variables,
        })
        return
      }

      // Get available APIs
      const apis = await window.api.api.list()
      if (apis.length === 0) {
        await addAssistantMessage('text', {
          text: 'No APIs available. Please import some API definitions in the API Library first.',
        })
        return
      }

      // Get target system config
      const targetConfig = await window.api.settings.get<TargetSystemConfig>('target_system_config')
      const baseUrl = targetConfig?.baseUrl || 'http://localhost:3000'

      // ============================================
      // Smart input processing flow
      // ============================================
      const parsedInput = detectAndParseInput(text)

      // Mode 1: Direct JSON call - user provided complete apiId/apiName and parameters
      if (parsedInput.type === 'json_direct' && parsedInput.directCall) {
        const { apiId, apiName, parameters } = parsedInput.directCall

        // Find matching API
        let matchedApi: ApiDefinition | undefined
        if (apiId) {
          matchedApi = apis.find((s) => s.id === apiId)
        }
        if (!matchedApi && apiName) {
          matchedApi = apis.find(
            (s) => s.name.toLowerCase() === apiName.toLowerCase() ||
                   s.name.includes(apiName) ||
                   apiName.includes(s.name)
          )
        }

        if (matchedApi) {
          await addAssistantMessage('text', {
            text: `Detected JSON format request, calling ${matchedApi.name}...`,
          })

          const result = await callApi(matchedApi.id, parameters, baseUrl)
          await addAssistantMessage('api_call', {
            text: result.success
              ? `${matchedApi.name} call successful`
              : `${matchedApi.name} call failed: ${result.response.statusText}`,
            apiCall: result,
          })
          return
        } else {
          await addAssistantMessage('text', {
            text: `Cannot find API: ${apiId || apiName}. Using AI to analyze your request...`,
          })
        }
      }

      // Mode 2&3: Need LLM analysis
      // Use Tool Calling to let LLM decide which API to call
      await addAssistantMessage('text', {
        text: 'Analyzing your request...',
      })

      const tools = apisToTools(apis)
      const toolNameToApiId = new Map(
        apis.map((s) => [s.id.replace(/[^a-zA-Z0-9_-]/g, '_'), s.id])
      )

      // Build system prompt
      const systemPrompt = `You are an API testing assistant. Based on user requests, select the appropriate API tool to call.

Rules:
1. If user wants to execute an API operation, call the corresponding tool
2. If user request is unclear or just conversation, reply directly
3. Extract necessary parameters from user request
4. If parameters are incomplete, use reasonable defaults or ask user

${context.lastResponse ? `Context info - Last API call result: ${JSON.stringify(context.lastResponse).slice(0, 500)}` : ''}`

      try {
        const llmResult = await window.api.llm.chatWithTools(
          [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: parsedInput.rawText },
          ],
          tools
        )

        if (llmResult.error) {
          // Tool Calling failed, fall back to simple LLM analysis
          await addAssistantMessage('text', {
            text: `AI analysis error: ${llmResult.error}`,
          })
          return
        }

        // Check if there are tool calls
        if (llmResult.toolCalls && llmResult.toolCalls.length > 0) {
          // Execute all tool calls
          for (const toolCall of llmResult.toolCalls) {
            const apiId = toolNameToApiId.get(toolCall.name) || toolCall.name
            const matchedApi = apis.find((s) => s.id === apiId)

            if (!matchedApi) {
              await addAssistantMessage('text', {
                text: `AI selected unknown tool: ${toolCall.name}`,
              })
              continue
            }

            await addAssistantMessage('text', {
              text: `AI decided to call: ${matchedApi.name}\nParameters: ${JSON.stringify(toolCall.arguments, null, 2)}`,
            })

            const result = await callApi(matchedApi.id, toolCall.arguments, baseUrl)
            await addAssistantMessage('api_call', {
              text: result.success
                ? `${matchedApi.name} call successful`
                : `${matchedApi.name} call failed: ${result.response.statusText}`,
              apiCall: result,
            })
          }
        } else if (llmResult.content) {
          // No tool calls, return LLM text response
          await addAssistantMessage('text', {
            text: llmResult.content,
          })
        } else {
          await addAssistantMessage('text', {
            text: `Sorry, I cannot understand your request. Available APIs include:\n${apis
              .slice(0, 5)
              .map((s) => `- ${s.name}: ${s.description}`)
              .join('\n')}${apis.length > 5 ? `\n... and ${apis.length - 5} more` : ''}`,
          })
        }
      } catch (llmError) {
        // LLM Tool Calling completely failed, fall back to old analysis method
        console.error('Tool calling failed, falling back to simple analysis:', llmError)

        const llmResult = await analyzeIntentWithLLM(text, apis, context)

        if (llmResult.error) {
          await addAssistantMessage('text', { text: llmResult.error })
          return
        }

        if (llmResult.type === 'chat') {
          await addAssistantMessage('text', {
            text: llmResult.response || 'I can help you call APIs. Tell me what you want to do?',
          })
          return
        }

        if (llmResult.type === 'api_call' && llmResult.apiId) {
          const matchedApi = apis.find((s) => s.id === llmResult.apiId)
          if (matchedApi) {
            const result = await callApi(matchedApi.id, llmResult.parameters || {}, baseUrl)
            await addAssistantMessage('api_call', {
              text: result.success
                ? `${matchedApi.name} call successful`
                : `${matchedApi.name} call failed: ${result.response.statusText}`,
              apiCall: result,
            })
          }
        }
      }
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to send message',
      })
    } finally {
      set({ sending: false })
    }
  },

  addAssistantMessage: async (type, content) => {
    const { currentSession, messages } = get()
    if (!currentSession) {
      throw new Error('No current session')
    }

    const message = await window.api.agent.addMessage({
      sessionId: currentSession.id,
      role: 'assistant',
      type,
      content,
    })

    set({ messages: [...messages, message] })
    return message
  },

  callApi: async (apiId, parameters, baseUrl) => {
    const { currentSession, context } = get()
    if (!currentSession) {
      throw new Error('No current session')
    }

    const result = await window.api.agent.callApi(apiId, parameters, baseUrl)

    // Update context
    const newContext: ExecutionContext = {
      ...context,
      lastResponse: result.response.body,
      history: [
        ...context.history,
        {
          messageId: '',
          apiCall: result,
        },
      ],
    }

    await window.api.agent.updateContext(currentSession.id, newContext)
    set({ context: newContext })

    return result
  },

  setContextVariable: (name, value) => {
    const { context, currentSession } = get()
    if (!currentSession) return

    const newContext: ExecutionContext = {
      ...context,
      variables: {
        ...context.variables,
        [name]: value,
      },
    }

    set({ context: newContext })
    window.api.agent.updateContext(currentSession.id, newContext)
  },

  clearError: () => set({ error: null }),

  setPendingMessage: (message) => set({ pendingMessage: message }),

  consumePendingMessage: () => {
    const { pendingMessage } = get()
    if (pendingMessage) {
      set({ pendingMessage: null })
    }
    return pendingMessage
  },
}))
