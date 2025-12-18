import { ipcMain } from 'electron'
import { agentRepository } from '../repositories/agent-repository'
import { apiRepository } from '../repositories/api-repository'
import { sendRequest } from '../services/http-client'
import type { AgentSession, MessageRole, MessageType, MessageContent, ApiCallResult } from '../../shared/types/agent'

export function registerAgentHandlers(): void {
  console.log('[AgentHandlers] Registering agent handlers...')

  // ============ 会话管理 ============

  // 列出所有会话
  ipcMain.handle('agent:listSessions', async () => {
    console.log('[AgentHandler] listSessions called')
    const sessions = agentRepository.listSessions()
    // Ensure plain objects for IPC
    return JSON.parse(JSON.stringify(sessions))
  })

  // 获取单个会话
  ipcMain.handle('agent:getSession', async (_, id: string) => {
    const session = agentRepository.getSession(id)
    return session ? JSON.parse(JSON.stringify(session)) : null
  })

  // 创建会话
  ipcMain.handle('agent:createSession', async (_, title?: string) => {
    console.log('[AgentHandler] createSession START')
    try {
      const session = agentRepository.createSession(title)
      console.log('[AgentHandler] createSession session created:', session.id)
      const result = {
        id: String(session.id),
        title: String(session.title),
        createdAt: Number(session.createdAt),
        updatedAt: Number(session.updatedAt),
      }
      console.log('[AgentHandler] createSession returning:', result)
      return result
    } catch (err) {
      console.error('[AgentHandler] createSession ERROR:', err)
      throw err
    }
  })

  // 更新会话
  ipcMain.handle('agent:updateSession', async (_, id: string, updates: Partial<Pick<AgentSession, 'title'>>) => {
    return agentRepository.updateSession(id, updates)
  })

  // 删除会话
  ipcMain.handle('agent:deleteSession', async (_, id: string) => {
    return agentRepository.deleteSession(id)
  })

  // ============ 消息管理 ============

  // 获取会话消息
  ipcMain.handle('agent:getMessages', async (_, sessionId: string) => {
    const messages = agentRepository.getMessages(sessionId)
    return JSON.parse(JSON.stringify(messages))
  })

  // 添加消息
  ipcMain.handle(
    'agent:addMessage',
    async (
      _,
      message: {
        sessionId: string
        role: MessageRole
        type: MessageType
        content: MessageContent
      }
    ) => {
      const result = agentRepository.addMessage(message.sessionId, message.role, message.type, message.content)
      return JSON.parse(JSON.stringify(result))
    }
  )

  // 删除会话消息
  ipcMain.handle('agent:deleteMessages', async (_, sessionId: string) => {
    return agentRepository.deleteMessages(sessionId)
  })

  // ============ 上下文管理 ============

  // 获取上下文
  ipcMain.handle('agent:getContext', async (_, sessionId: string) => {
    const context = agentRepository.getContext(sessionId)
    return JSON.parse(JSON.stringify(context))
  })

  // 更新上下文
  ipcMain.handle('agent:updateContext', async (_, sessionId: string, context) => {
    return agentRepository.updateContext(sessionId, context)
  })

  // ============ Agent核心功能 ============

  // 调用API（执行API请求）
  ipcMain.handle(
    'agent:callApi',
    async (
      _,
      apiId: string,
      parameters: Record<string, unknown>,
      baseUrl: string
    ): Promise<ApiCallResult> => {
      const api = apiRepository.getById(apiId)
      if (!api) {
        return {
          apiId,
          apiName: 'Unknown',
          request: { method: 'GET', url: '' },
          response: {
            status: 0,
            statusText: 'API not found',
            body: null,
            duration: 0,
          },
          success: false,
        }
      }

      // 构建URL，替换路径参数
      let endpoint = api.api.endpoint
      for (const [key, value] of Object.entries(parameters)) {
        endpoint = endpoint.replace(`{${key}}`, String(value))
      }
      const url = baseUrl.replace(/\/$/, '') + endpoint

      // 构建请求体（如果有body参数）
      let body: string | undefined
      const bodyParams: Record<string, unknown> = {}
      for (const param of api.parameters) {
        if (param.in === 'body' && parameters[param.name] !== undefined) {
          bodyParams[param.name] = parameters[param.name]
        }
      }
      if (Object.keys(bodyParams).length > 0) {
        body = JSON.stringify(bodyParams)
      }

      // 构建查询参数
      const queryParams: string[] = []
      for (const param of api.parameters) {
        if (param.in === 'query' && parameters[param.name] !== undefined) {
          queryParams.push(`${param.name}=${encodeURIComponent(String(parameters[param.name]))}`)
        }
      }
      const finalUrl = queryParams.length > 0 ? `${url}?${queryParams.join('&')}` : url

      // 构建headers
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      }
      for (const param of api.parameters) {
        if (param.in === 'header' && parameters[param.name] !== undefined) {
          headers[param.name] = String(parameters[param.name])
        }
      }

      const startTime = Date.now()
      try {
        const response = await sendRequest({
          method: api.api.method,
          url: finalUrl,
          headers,
          body,
          timeout: 30000,
        })

        return {
          apiId,
          apiName: api.name,
          request: {
            method: api.api.method,
            url: finalUrl,
            headers,
            body: body ? JSON.parse(body) : undefined,
          },
          response: {
            status: response.status,
            statusText: response.statusText,
            body: response.body ? JSON.parse(response.body) : null,
            duration: response.duration,
          },
          success: api.response.successCodes.includes(response.status),
        }
      } catch (error) {
        return {
          apiId,
          apiName: api.name,
          request: {
            method: api.api.method,
            url: finalUrl,
            headers,
            body: body ? JSON.parse(body) : undefined,
          },
          response: {
            status: 0,
            statusText: error instanceof Error ? error.message : 'Request failed',
            body: null,
            duration: Date.now() - startTime,
          },
          success: false,
        }
      }
    }
  )
}
