/**
 * Settings Type Definitions
 */

// LLM Provider Types
export type LLMProvider = 'openai' | 'anthropic' | 'google' | 'ollama'

export interface LLMConfig {
  provider: LLMProvider
  apiKey: string
  model: string
  customEndpoint?: string
  // Google Vertex AI specific
  region?: string // Google Cloud region like us-central1, us-east4
  projectId?: string // Google Cloud project ID
  serviceAccountKey?: string // Service account JSON key (stringified)
}

// Target System Types
export interface TargetSystemConfig {
  baseUrl: string
  defaultHeaders?: string // JSON string of headers
  timeout?: number
}

// Legacy settings format (for migration)
export interface LegacyAppSettings {
  llmProvider?: string
  llmApiKey?: string
  llmModel?: string
  baseUrl?: string
}

// Model definitions by provider
export interface ModelOption {
  value: string
  label: string
}

export const PROVIDER_MODELS: Record<LLMProvider, ModelOption[]> = {
  openai: [
    { value: 'gpt-4o', label: 'GPT-4o (推荐)' },
    { value: 'gpt-4-turbo', label: 'GPT-4 Turbo' },
    { value: 'gpt-4', label: 'GPT-4' },
    { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
  ],
  anthropic: [
    { value: 'claude-3-opus-20240229', label: 'Claude 3 Opus' },
    { value: 'claude-3-sonnet-20240229', label: 'Claude 3 Sonnet (推荐)' },
    { value: 'claude-3-haiku-20240307', label: 'Claude 3 Haiku' },
  ],
  google: [
    { value: 'gemini-2.5-flash-preview-05-20', label: 'Gemini 2.5 Flash (推荐)' },
    { value: 'gemini-2.5-pro-preview-06-05', label: 'Gemini 2.5 Pro' },
    { value: 'gemini-2.0-flash-001', label: 'Gemini 2.0 Flash' },
    { value: 'gemini-1.5-pro-002', label: 'Gemini 1.5 Pro' },
    { value: 'gemini-1.5-flash-002', label: 'Gemini 1.5 Flash' },
  ],
  ollama: [
    { value: 'llama2', label: 'Llama 2' },
    { value: 'mistral', label: 'Mistral' },
    { value: 'codellama', label: 'Code Llama' },
    { value: 'custom', label: '自定义模型' },
  ],
}
