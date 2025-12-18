/**
 * Test Case Generator
 *
 * Uses LLM to generate test cases based on API definitions
 */

import { get } from '../../database'
import { createLLMClient } from '../llm/factory'
import { getPromptsByLanguage, buildGenerationPrompt } from './prompts'
import type { LLMConfig } from '../../../shared/types/settings'
import type { ApiDefinition, GeneratedTestCase, CaseGenerationOptions, TestStep } from '../../../shared/types'

interface SettingRow {
  key: string
  value: string
  updated_at: number
}

function getLLMConfig(): LLMConfig | null {
  const row = get<SettingRow>('SELECT * FROM settings WHERE key = ?', ['llm_config'])
  if (!row) return null

  try {
    return JSON.parse(row.value) as LLMConfig
  } catch {
    return null
  }
}

function getLanguageSetting(): string {
  const row = get<SettingRow>('SELECT * FROM settings WHERE key = ?', ['language'])
  if (!row) return 'zh'
  return row.value || 'zh'
}

/**
 * Sanitize JavaScript expressions in LLM output that break JSON parsing
 * Handles common patterns like "string".repeat(n), string concatenation, etc.
 */
function sanitizeJavaScriptExpressions(jsonString: string): string {
  let sanitized = jsonString

  // Pattern 1: "string".repeat(n) -> replace with a placeholder string
  // Match: "something".repeat(123) or 'something'.repeat(123)
  sanitized = sanitized.replace(
    /["']([^"']{0,50})["']\.repeat\(\s*\d+\s*\)/g,
    (match, str) => {
      // Generate a reasonable test string based on the original
      const repeated = (str || 'x').repeat(Math.min(10, 100))
      console.log(`[CaseGenerator] Sanitized JS expression: ${match} -> "${repeated.substring(0, 50)}..."`)
      return `"${repeated.substring(0, 100)}"`
    }
  )

  // Pattern 2: "string" + "string" concatenation
  sanitized = sanitized.replace(
    /["']([^"']*)["']\s*\+\s*["']([^"']*)["']/g,
    (match, s1, s2) => {
      const result = `"${s1}${s2}"`
      console.log(`[CaseGenerator] Sanitized string concat: ${match} -> ${result}`)
      return result
    }
  )

  // Pattern 3: Template literals `string` (not valid JSON)
  // BUT: Don't match markdown code block markers (```)
  // Only match single backticks that are NOT part of triple backticks
  sanitized = sanitized.replace(/(?<![`])`([^`]+)`(?![`])/g, (match, content) => {
    console.log(`[CaseGenerator] Sanitized template literal: ${match}`)
    return `"${content}"`
  })

  return sanitized
}

// Parse JSON from LLM response (handles markdown code blocks and JS expressions)
function parseJSONFromResponse(response: string): unknown {
  console.log('[CaseGenerator] Raw response length:', response.length)
  console.log('[CaseGenerator] Raw response preview:', response.substring(0, 200))

  let jsonString = response.trim()

  // Try multiple patterns to extract JSON from markdown code blocks
  const patterns = [
    /```json\s*([\s\S]*?)\s*```/,      // ```json ... ```
    /```\s*([\s\S]*?)\s*```/,          // ``` ... ```
    /```json\s*([\s\S]*)$/,            // ```json ... (no closing)
    /```\s*([\s\S]*)$/,                // ``` ... (no closing)
  ]

  for (const pattern of patterns) {
    const match = jsonString.match(pattern)
    if (match && match[1]) {
      console.log('[CaseGenerator] Extracted JSON using pattern:', pattern.toString())
      jsonString = match[1].trim()
      break
    }
  }

  // If still starts with ```, try to remove it manually
  if (jsonString.startsWith('```')) {
    console.log('[CaseGenerator] Manually removing markdown code block markers')
    jsonString = jsonString.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '').trim()
  }

  // Try to find JSON object or array boundaries
  if (!jsonString.startsWith('{') && !jsonString.startsWith('[')) {
    const jsonStart = jsonString.search(/[{[]/)
    if (jsonStart > 0) {
      console.log('[CaseGenerator] Found JSON start at position:', jsonStart)
      jsonString = jsonString.substring(jsonStart)
    }
  }

  console.log('[CaseGenerator] JSON string to parse (first 300 chars):', jsonString.substring(0, 300))

  // First attempt: try parsing directly
  try {
    return JSON.parse(jsonString)
  } catch (firstError) {
    console.log('[CaseGenerator] First parse attempt failed:', (firstError as Error).message)

    // Second attempt: sanitize JavaScript expressions and try again
    const sanitized = sanitizeJavaScriptExpressions(jsonString)
    if (sanitized !== jsonString) {
      try {
        console.log('[CaseGenerator] Trying sanitized JSON...')
        return JSON.parse(sanitized)
      } catch (secondError) {
        console.log('[CaseGenerator] Sanitized parse also failed:', (secondError as Error).message)
        // Fall through to throw the original error with more context
      }
    }

    // Re-throw with more context
    if (firstError instanceof SyntaxError) {
      // Try to find the problematic location
      const match = (firstError as Error).message.match(/position (\d+)/)
      if (match) {
        const pos = parseInt(match[1], 10)
        const context = jsonString.substring(Math.max(0, pos - 50), pos + 50)
        throw new Error(
          `${(firstError as Error).message}\n问题位置附近内容: ...${context}...`
        )
      }
    }
    throw firstError
  }
}

class CaseGenerator {
  /**
   * Generate test cases for an API
   */
  async generate(
    api: ApiDefinition,
    options: CaseGenerationOptions
  ): Promise<GeneratedTestCase[]> {
    const config = getLLMConfig()

    if (!config) {
      throw new Error('请先在设置中配置LLM Provider')
    }

    // Check for required credentials
    if (config.provider === 'google') {
      if (!config.serviceAccountKey) {
        throw new Error('请先在设置中配置 Service Account Key')
      }
    } else if (config.provider !== 'ollama' && !config.apiKey) {
      throw new Error('请先在设置中配置API Key')
    }

    const client = createLLMClient(config)

    // Get language setting for i18n prompts
    const language = getLanguageSetting()
    const { systemPrompt } = getPromptsByLanguage(language)

    console.log('[CaseGenerator] Generating test cases with language:', language)

    const userPrompt = buildGenerationPrompt(api, { ...options, language })

    // Call LLM with higher token limit to avoid truncation
    const result = await client.complete(
      [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      {
        temperature: 0.7,
        maxTokens: 8192,
      }
    )

    // Parse response
    const parsed = parseJSONFromResponse(result.content) as {
      testCases?: Array<{
        name: string
        description?: string
        category?: string
        priority?: string
        steps?: Array<{
          order?: number
          apiId?: string
          apiName?: string
          skillId?: string
          skillName?: string
          description?: string
          parameters?: Record<string, unknown>
          assertions?: Array<{
            type?: string
            field?: string
            expected?: unknown
          }>
        }>
        rationale?: string
        tags?: string[]
      }>
    }

    if (!parsed.testCases || !Array.isArray(parsed.testCases)) {
      throw new Error('LLM返回的数据格式无效')
    }

    // Transform to GeneratedTestCase format
    const generatedCases: GeneratedTestCase[] = parsed.testCases.map((tc, index) => {
      // Normalize category
      const validCategories = ['positive', 'boundary', 'negative', 'exception']
      const category = validCategories.includes(tc.category || '')
        ? (tc.category as 'positive' | 'boundary' | 'negative' | 'exception')
        : 'positive'

      // Normalize priority
      const validPriorities = ['P0', 'P1', 'P2']
      const priority = validPriorities.includes(tc.priority || '')
        ? (tc.priority as 'P0' | 'P1' | 'P2')
        : 'P1'

      // Transform steps
      const steps: TestStep[] = (tc.steps || []).map((step, stepIndex) => ({
        order: step.order ?? stepIndex,
        apiId: step.apiId || step.skillId || api.id,
        apiName: step.apiName || step.skillName || api.name,
        description: step.description || '',
        parameters: step.parameters || {},
        assertions: (step.assertions || []).map((a) => ({
          type: (a.type as 'status_code' | 'equals' | 'contains' | 'exists' | 'matches') || 'equals',
          field: a.field || '',
          expected: a.expected,
        })),
      }))

      return {
        id: `gen_${Date.now()}_${index}`,
        name: tc.name || `测试用例 ${index + 1}`,
        description: tc.description || null,
        steps,
        tags: tc.tags || ['自动生成'],
        folderId: null,
        category,
        priority,
        rationale: tc.rationale || '',
        accepted: undefined,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }
    })

    // Filter by focus if specified (safety net in case LLM doesn't follow instructions)
    let filteredCases = generatedCases
    if (options.focus && options.focus !== 'all') {
      filteredCases = generatedCases.filter((tc) => tc.category === options.focus)
      console.log(`[CaseGenerator] Filtered to ${filteredCases.length} ${options.focus} test cases (from ${generatedCases.length} total)`)
    }

    console.log(`[CaseGenerator] Returning ${Math.min(filteredCases.length, options.count)} test cases`)
    return filteredCases.slice(0, options.count)
  }
}

// Export singleton instance
export const caseGenerator = new CaseGenerator()
