/**
 * LLM Client Factory
 *
 * Creates appropriate LLM client based on provider configuration
 */

import type { LLMClient, LLMCompletionResult } from './types'
import type { LLMConfig, LLMProvider } from '../../../shared/types/settings'
import { GoogleAIClient } from './google-client'

/**
 * Placeholder clients for providers not yet implemented
 */
class OpenAIClient implements LLMClient {
  constructor(
    private apiKey: string,
    private model: string
  ) {}

  async complete(): Promise<LLMCompletionResult> {
    throw new Error('OpenAI client not yet implemented')
  }

  async validate(): Promise<boolean> {
    // Basic validation - check API key format
    return this.apiKey.startsWith('sk-') && this.apiKey.length > 20
  }

  async getModels(): Promise<string[]> {
    return ['gpt-4o', 'gpt-4-turbo', 'gpt-4', 'gpt-3.5-turbo']
  }
}

class AnthropicClient implements LLMClient {
  constructor(
    private apiKey: string,
    private model: string
  ) {}

  async complete(): Promise<LLMCompletionResult> {
    throw new Error('Anthropic client not yet implemented')
  }

  async validate(): Promise<boolean> {
    return this.apiKey.startsWith('sk-ant-') && this.apiKey.length > 20
  }

  async getModels(): Promise<string[]> {
    return ['claude-3-opus-20240229', 'claude-3-sonnet-20240229', 'claude-3-haiku-20240307']
  }
}

class OllamaClient implements LLMClient {
  constructor(
    private endpoint: string,
    private model: string
  ) {}

  async complete(): Promise<LLMCompletionResult> {
    throw new Error('Ollama client not yet implemented')
  }

  async validate(): Promise<boolean> {
    try {
      const response = await fetch(`${this.endpoint}/api/tags`)
      return response.ok
    } catch {
      return false
    }
  }

  async getModels(): Promise<string[]> {
    try {
      const response = await fetch(`${this.endpoint}/api/tags`)
      if (!response.ok) return []
      const data = (await response.json()) as { models?: { name: string }[] }
      return data.models?.map((m) => m.name) || []
    } catch {
      return ['llama2', 'mistral', 'codellama']
    }
  }
}

/**
 * Create an LLM client based on the configuration
 */
export function createLLMClient(config: LLMConfig): LLMClient {
  switch (config.provider) {
    case 'google':
      return new GoogleAIClient({
        apiKey: config.apiKey,
        model: config.model,
        projectId: config.projectId,
        location: config.region,
        serviceAccountKey: config.serviceAccountKey,
      })

    case 'openai':
      return new OpenAIClient(config.apiKey, config.model)

    case 'anthropic':
      return new AnthropicClient(config.apiKey, config.model)

    case 'ollama':
      return new OllamaClient(config.customEndpoint || 'http://localhost:11434', config.model)

    default:
      throw new Error(`Unknown LLM provider: ${config.provider}`)
  }
}

/**
 * Get the current LLM client from saved settings
 */
export async function getLLMClient(): Promise<LLMClient | null> {
  // This would need access to settings - implemented in IPC handlers
  return null
}
