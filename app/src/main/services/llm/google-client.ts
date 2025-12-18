/**
 * Google AI (Gemini) Client
 *
 * Supports two authentication modes:
 * 1. Google AI Studio - Simple API key (generativelanguage.googleapis.com)
 * 2. Vertex AI - Project ID + Location + Service Account (aiplatform.googleapis.com)
 */

import type {
  LLMClient,
  LLMMessage,
  LLMCompletionOptions,
  LLMCompletionResult,
  LLMToolDefinition,
  LLMToolCallResult,
  LLMToolCall,
} from './types'
import * as crypto from 'crypto'

const DEFAULT_GOOGLE_AI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta'

interface GeminiContent {
  role: 'user' | 'model'
  parts: Array<{ text?: string; functionCall?: { name: string; args: Record<string, unknown> } }>
}

interface GeminiFunctionCall {
  name: string
  args: Record<string, unknown>
}

interface GeminiPart {
  text?: string
  functionCall?: GeminiFunctionCall
}

interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: GeminiPart[]
      role: string
    }
    finishReason: string
  }>
  usageMetadata?: {
    promptTokenCount: number
    candidatesTokenCount: number
    totalTokenCount: number
  }
}

// Gemini Tool/Function Declaration format
interface GeminiFunctionDeclaration {
  name: string
  description: string
  parameters: {
    type: 'object'
    properties: Record<string, { type: string; description?: string; enum?: string[] }>
    required?: string[]
  }
}

interface ServiceAccountKey {
  type: string
  project_id: string
  private_key_id: string
  private_key: string
  client_email: string
  client_id: string
  auth_uri: string
  token_uri: string
}

interface GoogleConfig {
  apiKey?: string
  projectId?: string
  location?: string
  serviceAccountKey?: string // JSON string
  model: string
}

export class GoogleAIClient implements LLMClient {
  private config: GoogleConfig
  private accessToken: string | null = null
  private tokenExpiry: number = 0

  constructor(config: GoogleConfig) {
    this.config = config
  }

  // Check if using Vertex AI mode
  private isVertexAI(): boolean {
    return !!(this.config.projectId && this.config.location && this.config.serviceAccountKey)
  }

  // Get access token for Vertex AI using service account
  private async getAccessToken(): Promise<string> {
    // Return cached token if still valid
    if (this.accessToken && Date.now() < this.tokenExpiry - 60000) {
      return this.accessToken
    }

    if (!this.config.serviceAccountKey) {
      throw new Error('Service account key is required for Vertex AI')
    }

    const serviceAccount = JSON.parse(this.config.serviceAccountKey) as ServiceAccountKey

    // Create JWT
    const now = Math.floor(Date.now() / 1000)
    const header = {
      alg: 'RS256',
      typ: 'JWT',
    }
    const payload = {
      iss: serviceAccount.client_email,
      scope: 'https://www.googleapis.com/auth/cloud-platform',
      aud: serviceAccount.token_uri,
      iat: now,
      exp: now + 3600,
    }

    const headerB64 = Buffer.from(JSON.stringify(header)).toString('base64url')
    const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url')
    const signatureInput = `${headerB64}.${payloadB64}`

    // Sign with private key
    const sign = crypto.createSign('RSA-SHA256')
    sign.update(signatureInput)
    const signature = sign.sign(serviceAccount.private_key, 'base64url')

    const jwt = `${signatureInput}.${signature}`

    // Exchange JWT for access token
    const tokenResponse = await fetch(serviceAccount.token_uri, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: jwt,
      }),
    })

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text()
      throw new Error(`Failed to get access token: ${errorText}`)
    }

    const tokenData = (await tokenResponse.json()) as { access_token: string; expires_in: number }
    this.accessToken = tokenData.access_token
    this.tokenExpiry = Date.now() + tokenData.expires_in * 1000

    return this.accessToken
  }

  // Build URL based on authentication mode
  private async buildUrl(action: string): Promise<{ url: string; headers: Record<string, string> }> {
    if (this.isVertexAI()) {
      // Vertex AI endpoint
      const { projectId, location, model } = this.config
      // Always use v1 for Vertex AI
      const url = `https://${location}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${location}/publishers/google/models/${model}:${action}`
      const accessToken = await this.getAccessToken()
      console.log('Vertex AI Request URL:', url)
      return {
        url,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
      }
    } else {
      // Google AI Studio endpoint
      const url = `${DEFAULT_GOOGLE_AI_API_BASE}/models/${this.config.model}:${action}?key=${this.config.apiKey}`
      return {
        url,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    }
  }

  async complete(
    messages: LLMMessage[],
    options: LLMCompletionOptions = {}
  ): Promise<LLMCompletionResult> {
    const { url, headers } = await this.buildUrl('generateContent')

    // Convert messages to Gemini format
    const contents = this.convertMessages(messages)

    // Extract system instruction if present
    const systemMessage = messages.find((m) => m.role === 'system')
    const systemInstruction = systemMessage
      ? { parts: [{ text: systemMessage.content }] }
      : undefined

    const requestBody = {
      contents,
      systemInstruction,
      generationConfig: {
        temperature: options.temperature ?? 0.7,
        maxOutputTokens: options.maxTokens ?? 2048,
        stopSequences: options.stopSequences,
      },
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Google AI API error: ${response.status} - ${errorText}`)
      }

      const data = (await response.json()) as GeminiResponse

      if (!data.candidates || data.candidates.length === 0) {
        throw new Error('No response from Google AI')
      }

      const candidate = data.candidates[0]
      const content = candidate.content.parts.map((p) => p.text).join('')

      return {
        content,
        finishReason: this.mapFinishReason(candidate.finishReason),
        usage: data.usageMetadata
          ? {
              promptTokens: data.usageMetadata.promptTokenCount,
              completionTokens: data.usageMetadata.candidatesTokenCount,
              totalTokens: data.usageMetadata.totalTokenCount,
            }
          : undefined,
      }
    } catch (error) {
      console.error('Google AI completion error:', error)
      throw error
    }
  }

  async validate(): Promise<boolean> {
    try {
      const { url, headers } = await this.buildUrl('generateContent')

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Hi' }] }],
          generationConfig: {
            maxOutputTokens: 10,
          },
        }),
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Google AI validation failed:', response.status)
        console.error('Request URL:', url)
        console.error('Error response:', errorText)
        return false
      }

      const data = (await response.json()) as GeminiResponse
      return !!(data.candidates && data.candidates.length > 0)
    } catch (error) {
      console.error('Google AI validation error:', error)
      return false
    }
  }

  async getModels(): Promise<string[]> {
    try {
      if (this.isVertexAI()) {
        // Vertex AI - return common Gemini models available in Vertex AI
        return [
          'gemini-2.5-flash-preview-05-20',
          'gemini-2.5-pro-preview-06-05',
          'gemini-2.0-flash-001',
          'gemini-1.5-pro-002',
          'gemini-1.5-flash-002',
          'gemini-1.5-pro-001',
          'gemini-1.5-flash-001',
        ]
      }

      // Google AI Studio - fetch from API
      const url = `${DEFAULT_GOOGLE_AI_API_BASE}/models?key=${this.config.apiKey}`
      const response = await fetch(url)

      if (!response.ok) {
        return []
      }

      const data = (await response.json()) as { models?: { name: string }[] }
      return (
        data.models
          ?.filter((m) => m.name.includes('gemini'))
          .map((m) => m.name.replace('models/', '')) || []
      )
    } catch {
      return []
    }
  }

  private convertMessages(messages: LLMMessage[]): GeminiContent[] {
    // Filter out system messages (handled separately) and convert
    return messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }))
  }

  private mapFinishReason(reason: string): 'stop' | 'length' | 'error' {
    switch (reason) {
      case 'STOP':
        return 'stop'
      case 'MAX_TOKENS':
        return 'length'
      default:
        return 'error'
    }
  }

  private mapToolCallFinishReason(reason: string): 'stop' | 'tool_calls' | 'length' | 'error' {
    switch (reason) {
      case 'STOP':
        return 'stop'
      case 'MAX_TOKENS':
        return 'length'
      // Gemini uses different finish reasons for function calls
      case 'FUNCTION_CALL':
      case 'TOOL_CALL':
        return 'tool_calls'
      default:
        // If we have function calls in the response, it's a tool_calls finish
        return 'stop'
    }
  }

  /**
   * Convert our tool definitions to Gemini's function declaration format
   */
  private convertToolsToGemini(tools: LLMToolDefinition[]): { functionDeclarations: GeminiFunctionDeclaration[] } {
    return {
      functionDeclarations: tools
        .filter((tool) => tool && tool.name) // Filter out invalid tools
        .map((tool) => {
          // Handle tools with missing or invalid parameters
          const properties = tool.parameters?.properties || {}
          const required = tool.parameters?.required || []

          return {
            name: tool.name,
            description: tool.description || '',
            parameters: {
              type: 'object' as const,
              properties: Object.fromEntries(
                Object.entries(properties).map(([key, value]) => [
                  key,
                  {
                    type: value?.type === 'integer' ? 'number' : (value?.type || 'string'),
                    description: value?.description,
                    enum: value?.enum,
                  },
                ])
              ),
              required,
            },
          }
        }),
    }
  }

  /**
   * Send a chat completion request with tools (function calling)
   */
  async completeWithTools(
    messages: LLMMessage[],
    tools: LLMToolDefinition[],
    options: LLMCompletionOptions = {}
  ): Promise<LLMToolCallResult> {
    const { url, headers } = await this.buildUrl('generateContent')

    // Convert messages to Gemini format
    const contents = this.convertMessages(messages)

    // Extract system instruction if present
    const systemMessage = messages.find((m) => m.role === 'system')
    const systemInstruction = systemMessage
      ? { parts: [{ text: systemMessage.content }] }
      : undefined

    // Convert tools to Gemini format
    const geminiTools = this.convertToolsToGemini(tools)

    const requestBody = {
      contents,
      systemInstruction,
      tools: [geminiTools],
      toolConfig: {
        functionCallingConfig: {
          mode: 'AUTO', // AUTO allows model to decide when to call functions
        },
      },
      generationConfig: {
        temperature: options.temperature ?? 0.7,
        maxOutputTokens: options.maxTokens ?? 2048,
        stopSequences: options.stopSequences,
      },
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        const errorText = await response.text()
        return {
          finishReason: 'error',
          error: `Google AI API error: ${response.status} - ${errorText}`,
        }
      }

      const data = (await response.json()) as GeminiResponse

      if (!data.candidates || data.candidates.length === 0) {
        return {
          finishReason: 'error',
          error: 'No response from Google AI',
        }
      }

      const candidate = data.candidates[0]
      const parts = candidate.content.parts

      // Check for function calls in the response
      const functionCalls = parts.filter((p) => p.functionCall)
      const textParts = parts.filter((p) => p.text)

      if (functionCalls.length > 0) {
        // Convert to our LLMToolCall format
        const toolCalls: LLMToolCall[] = functionCalls.map((fc, index) => ({
          id: `call_${Date.now()}_${index}`,
          name: fc.functionCall!.name,
          arguments: fc.functionCall!.args,
        }))

        return {
          toolCalls,
          content: textParts.map((p) => p.text).join(''),
          finishReason: 'tool_calls',
          usage: data.usageMetadata
            ? {
                promptTokens: data.usageMetadata.promptTokenCount,
                completionTokens: data.usageMetadata.candidatesTokenCount,
                totalTokens: data.usageMetadata.totalTokenCount,
              }
            : undefined,
        }
      }

      // No function calls, just text response
      return {
        content: textParts.map((p) => p.text).join(''),
        finishReason: this.mapToolCallFinishReason(candidate.finishReason),
        usage: data.usageMetadata
          ? {
              promptTokens: data.usageMetadata.promptTokenCount,
              completionTokens: data.usageMetadata.candidatesTokenCount,
              totalTokens: data.usageMetadata.totalTokenCount,
            }
          : undefined,
      }
    } catch (error) {
      console.error('Google AI tool calling error:', error)
      return {
        finishReason: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }
}
