/**
 * LLM IPC Handlers
 *
 * Handles LLM-related IPC calls from the renderer process
 */

import { ipcMain } from 'electron'
import { get } from '../database'
import { createLLMClient } from '../services/llm/factory'
import type { LLMConfig } from '../../shared/types/settings'
import type { LLMToolDefinition, LLMToolCallResult } from '../services/llm/types'

interface SettingRow {
  key: string
  value: string
  updated_at: number
}

async function getLLMConfig(): Promise<LLMConfig | null> {
  const row = get<SettingRow>('SELECT * FROM settings WHERE key = ?', ['llm_config'])
  if (!row) return null

  try {
    return JSON.parse(row.value) as LLMConfig
  } catch {
    return null
  }
}

export function registerLLMHandlers() {
  // Chat with LLM
  ipcMain.handle(
    'llm:chat',
    async (
      _event,
      messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>
    ): Promise<{ content: string; error?: string }> => {
      try {
        const config = await getLLMConfig()

        if (!config) {
          return {
            content: '',
            error: '请先在设置中配置LLM Provider和API Key',
          }
        }

        // Check for required credentials based on provider
        if (config.provider === 'google') {
          // Google Vertex AI uses service account key instead of API key
          if (!config.serviceAccountKey) {
            return {
              content: '',
              error: '请先在设置中配置 Service Account Key',
            }
          }
        } else if (config.provider !== 'ollama' && !config.apiKey) {
          return {
            content: '',
            error: '请先在设置中配置API Key',
          }
        }

        const client = createLLMClient(config)
        const result = await client.complete(messages)

        return { content: result.content }
      } catch (error) {
        console.error('LLM chat error:', error)
        return {
          content: '',
          error: error instanceof Error ? error.message : 'LLM调用失败',
        }
      }
    }
  )

  // Validate LLM configuration
  ipcMain.handle('llm:validate', async (): Promise<{ valid: boolean; error?: string }> => {
    try {
      const config = await getLLMConfig()

      if (!config) {
        return { valid: false, error: '未配置LLM' }
      }

      const client = createLLMClient(config)
      const isValid = await client.validate()

      return { valid: isValid, error: isValid ? undefined : 'API Key无效或无法连接' }
    } catch (error) {
      return {
        valid: false,
        error: error instanceof Error ? error.message : '验证失败',
      }
    }
  })

  // List available models
  ipcMain.handle('llm:listModels', async (): Promise<{ models: string[]; error?: string }> => {
    try {
      const config = await getLLMConfig()

      if (!config) {
        return { models: [], error: '请先配置LLM Provider和API Key' }
      }

      // Check for required credentials based on provider
      if (config.provider === 'google') {
        if (!config.serviceAccountKey) {
          return { models: [], error: '请先配置 Service Account Key' }
        }
      } else if (config.provider !== 'ollama' && !config.apiKey) {
        return { models: [], error: '请先配置API Key' }
      }

      const client = createLLMClient(config)
      const models = await client.getModels()

      return { models }
    } catch (error) {
      return {
        models: [],
        error: error instanceof Error ? error.message : '获取模型列表失败',
      }
    }
  })

  // Chat with LLM using tools (function calling)
  ipcMain.handle(
    'llm:chatWithTools',
    async (
      _event,
      messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
      tools: LLMToolDefinition[]
    ): Promise<LLMToolCallResult> => {
      try {
        const config = await getLLMConfig()

        if (!config) {
          return {
            finishReason: 'error',
            error: '请先在设置中配置LLM Provider和API Key',
          }
        }

        // Check for required credentials based on provider
        if (config.provider === 'google') {
          if (!config.serviceAccountKey) {
            return {
              finishReason: 'error',
              error: '请先在设置中配置 Service Account Key',
            }
          }
        } else if (config.provider !== 'ollama' && !config.apiKey) {
          return {
            finishReason: 'error',
            error: '请先在设置中配置API Key',
          }
        }

        const client = createLLMClient(config)

        // Check if client supports tool calling
        if (!client.completeWithTools) {
          // Fallback: use regular completion and try to parse intent from response
          const result = await client.complete(messages)
          return {
            content: result.content,
            finishReason: 'stop',
          }
        }

        // Filter out invalid tools and ensure all tools have proper structure
        const validTools = (tools || []).filter((tool) => {
          if (!tool || !tool.name) return false
          // Ensure parameters has required structure
          if (!tool.parameters) {
            tool.parameters = { type: 'object', properties: {}, required: [] }
          } else if (!tool.parameters.properties) {
            tool.parameters.properties = {}
          }
          if (!tool.parameters.required) {
            tool.parameters.required = []
          }
          return true
        })

        console.log(`[LLM:chatWithTools] Processing ${validTools.length} valid tools out of ${tools?.length || 0} total`)

        const result = await client.completeWithTools(messages, validTools)
        return result
      } catch (error) {
        console.error('LLM chat with tools error:', error)
        return {
          finishReason: 'error',
          error: error instanceof Error ? error.message : 'LLM调用失败',
        }
      }
    }
  )
}
