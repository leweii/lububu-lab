/**
 * Intent Parser - 基于规则的意图识别
 *
 * 在没有LLM可用时使用简单的模式匹配来识别用户意图
 */

import type { AgentIntent } from '../../../shared/types/agent'

interface ParsedIntent {
  intent: AgentIntent
  confidence: number
}

// 意图模式定义
const INTENT_PATTERNS: Array<{
  patterns: RegExp[]
  intentType: string
  extractor?: (match: RegExpMatchArray, input: string) => Record<string, unknown>
}> = [
  // 执行测试
  {
    patterns: [
      /执行[测试用例]*[：:]*[「「【\[]*(.+?)[」」】\]]*/i,
      /运行[测试用例]*[：:]*[「「【\[]*(.+?)[」」】\]]*/i,
      /跑[一下]*[测试用例]*[：:]*[「「【\[]*(.+?)[」」】\]]*/i,
    ],
    intentType: 'execute_test',
    extractor: (match) => ({ testCaseName: match[1]?.trim() }),
  },

  // 显示上下文
  {
    patterns: [
      /显示[当前]*上下文/i,
      /查看[当前]*变量/i,
      /当前[有哪些]*变量/i,
    ],
    intentType: 'show_context',
  },

  // 保存为测试用例
  {
    patterns: [
      /保存为测试[用例]*/i,
      /把[刚才的]*[操作]*保存为测试/i,
      /创建测试用例/i,
    ],
    intentType: 'save_as_test_case',
  },

  // API调用 - 创建
  {
    patterns: [
      /创建[一个]*[名为|叫]*[「「【\[]*(.+?)[」」】\]]*[的]*(.+?)(?:[,，]|$)/i,
      /新建[一个]*(.+)/i,
      /添加[一个]*(.+)/i,
    ],
    intentType: 'call_api',
    extractor: (match, input) => {
      // 尝试提取参数
      const params: Record<string, unknown> = {}

      // 提取名称
      const nameMatch = input.match(/名[为称叫][「「【\[]*([^」」】\],，]+)[」」】\]]*/i)
      if (nameMatch) params.name = nameMatch[1]

      // 提取价格
      const priceMatch = input.match(/价格[是为]?(\d+(?:\.\d+)?)[元块]?/i)
      if (priceMatch) params.price = parseFloat(priceMatch[1])

      return {
        action: 'create',
        description: match[0],
        parameters: params,
      }
    },
  },

  // API调用 - 查询
  {
    patterns: [
      /查询[一下]*(.+)/i,
      /获取[一下]*(.+)/i,
      /查看[一下]*(.+)/i,
      /搜索[一下]*(.+)/i,
    ],
    intentType: 'call_api',
    extractor: (match, input) => {
      const params: Record<string, unknown> = {}

      // 提取ID
      const idMatch = input.match(/[Ii][Dd][是为]?[「「【\[]*(\w+)[」」】\]]*/i)
        || input.match(/(\d+)[的]/)
      if (idMatch) params.id = idMatch[1]

      return {
        action: 'query',
        description: match[0],
        parameters: params,
      }
    },
  },

  // API调用 - 删除
  {
    patterns: [
      /删除[一下]*(.+)/i,
      /移除[一下]*(.+)/i,
    ],
    intentType: 'call_api',
    extractor: (match, input) => {
      const params: Record<string, unknown> = {}

      // 提取ID
      const idMatch = input.match(/[Ii][Dd][是为]?[「「【\[]*(\w+)[」」】\]]*/i)
        || input.match(/(\d+)/)
      if (idMatch) params.id = idMatch[1]

      return {
        action: 'delete',
        description: match[0],
        parameters: params,
      }
    },
  },

  // API调用 - 更新
  {
    patterns: [
      /更新[一下]*(.+)/i,
      /修改[一下]*(.+)/i,
    ],
    intentType: 'call_api',
    extractor: (match, input) => {
      const params: Record<string, unknown> = {}

      // 提取ID
      const idMatch = input.match(/[Ii][Dd][是为]?[「「【\[]*(\w+)[」」】\]]*/i)
      if (idMatch) params.id = idMatch[1]

      return {
        action: 'update',
        description: match[0],
        parameters: params,
      }
    },
  },
]

/**
 * 解析用户输入识别意图
 */
export function parseIntent(input: string): ParsedIntent {
  const trimmedInput = input.trim()

  for (const pattern of INTENT_PATTERNS) {
    for (const regex of pattern.patterns) {
      const match = trimmedInput.match(regex)
      if (match) {
        const extracted = pattern.extractor ? pattern.extractor(match, trimmedInput) : {}

        // 根据意图类型构建结果
        switch (pattern.intentType) {
          case 'execute_test':
            return {
              intent: {
                type: 'execute_test',
                testCaseName: (extracted.testCaseName as string) || '',
              },
              confidence: 0.8,
            }

          case 'show_context':
            return {
              intent: { type: 'show_context' },
              confidence: 0.9,
            }

          case 'save_as_test_case':
            return {
              intent: {
                type: 'save_as_test_case',
                name: extracted.name as string | undefined,
              },
              confidence: 0.8,
            }

          case 'call_api':
            return {
              intent: {
                type: 'call_api',
                apiName: '', // 将由后续的API匹配填充
                parameters: (extracted.parameters as Record<string, unknown>) || {},
              },
              confidence: 0.7,
            }
        }
      }
    }
  }

  // 如果没有匹配到明确的意图，作为通用API调用尝试
  if (trimmedInput.length > 0) {
    return {
      intent: {
        type: 'call_api',
        apiName: '',
        parameters: {},
      },
      confidence: 0.5,
    }
  }

  return {
    intent: { type: 'unknown' },
    confidence: 0,
  }
}

/**
 * 从输入中提取参数引用
 * 例如: "用上一步返回的id" -> { useLastResponse: 'id' }
 */
export function extractContextReferences(input: string): {
  useLastResponse?: string
  variables?: string[]
} {
  const result: { useLastResponse?: string; variables?: string[] } = {}

  // 上一步结果引用
  const lastResponseMatch = input.match(/上一步[返回的]*(.+)/i)
  if (lastResponseMatch) {
    result.useLastResponse = lastResponseMatch[1]?.trim()
  }

  // 变量引用
  const varMatches = input.matchAll(/\{\{(\w+)\}\}/g)
  const variables: string[] = []
  for (const match of varMatches) {
    variables.push(match[1])
  }
  if (variables.length > 0) {
    result.variables = variables
  }

  return result
}
