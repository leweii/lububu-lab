import type { SkillSkeleton, SkillParameter, HttpMethod } from '../../../shared/types/skill'

interface ParsedCurl {
  method: HttpMethod
  url: string
  headers: Record<string, string>
  data: string | null
}

function parseSingleCurl(curlCommand: string): ParsedCurl | null {
  // 移除换行符和多余空格
  const normalized = curlCommand
    .replace(/\\\n/g, ' ')
    .replace(/\\\r\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!normalized.toLowerCase().startsWith('curl ')) {
    return null
  }

  let method: HttpMethod = 'GET'
  let url = ''
  const headers: Record<string, string> = {}
  let data: string | null = null

  // 简单的参数解析
  const parts: string[] = []
  let current = ''
  let inQuote = false
  let quoteChar = ''

  for (let i = 5; i < normalized.length; i++) {
    const char = normalized[i]

    if (!inQuote && (char === '"' || char === "'")) {
      inQuote = true
      quoteChar = char
    } else if (inQuote && char === quoteChar) {
      inQuote = false
      quoteChar = ''
    } else if (!inQuote && char === ' ') {
      if (current) {
        parts.push(current)
        current = ''
      }
    } else {
      current += char
    }
  }
  if (current) parts.push(current)

  // 解析参数
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]

    if (part === '-X' || part === '--request') {
      const nextPart = parts[i + 1]?.toUpperCase()
      if (nextPart && ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'].includes(nextPart)) {
        method = nextPart as HttpMethod
        i++
      }
    } else if (part === '-H' || part === '--header') {
      const header = parts[i + 1]
      if (header) {
        const colonIndex = header.indexOf(':')
        if (colonIndex > 0) {
          const key = header.substring(0, colonIndex).trim()
          const value = header.substring(colonIndex + 1).trim()
          headers[key] = value
        }
        i++
      }
    } else if (part === '-d' || part === '--data' || part === '--data-raw' || part === '--data-binary') {
      data = parts[i + 1] || null
      if (!method || method === 'GET') {
        method = 'POST'
      }
      i++
    } else if (!part.startsWith('-') && !url) {
      // 可能是URL
      if (part.startsWith('http://') || part.startsWith('https://') || part.startsWith('/')) {
        url = part
      }
    }
  }

  if (!url) {
    return null
  }

  return { method, url, headers, data }
}

function extractEndpoint(url: string): string {
  try {
    const parsed = new URL(url)
    return parsed.pathname + parsed.search
  } catch {
    // 可能已经是路径
    return url.startsWith('/') ? url : `/${url}`
  }
}

function extractBodyParams(data: string | null): SkillParameter[] {
  if (!data) return []

  const params: SkillParameter[] = []

  // 尝试解析为JSON
  try {
    const json = JSON.parse(data)
    if (typeof json === 'object' && json !== null) {
      for (const key of Object.keys(json)) {
        const value = json[key]
        params.push({
          name: key,
          type: typeof value === 'number' ? 'number' : typeof value === 'boolean' ? 'boolean' : 'string',
          required: false,
          description: '',
          in: 'body',
        })
      }
      return params
    }
  } catch {
    // 不是JSON
  }

  // 尝试解析为表单数据
  try {
    const formPairs = data.split('&')
    for (const pair of formPairs) {
      const [key] = pair.split('=')
      if (key) {
        params.push({
          name: decodeURIComponent(key),
          type: 'string',
          required: false,
          description: '',
          in: 'body',
        })
      }
    }
  } catch {
    // 忽略解析错误
  }

  return params
}

export function parseCurl(content: string): { skills: SkillSkeleton[]; errors: string[]; warnings: string[] } {
  const skills: SkillSkeleton[] = []
  const errors: string[] = []
  const warnings: string[] = []

  // 分割多个curl命令（按curl关键字分割）
  const commands = content
    .split(/(?=curl\s)/i)
    .map((cmd) => cmd.trim())
    .filter((cmd) => cmd.toLowerCase().startsWith('curl '))

  if (commands.length === 0) {
    errors.push('未找到有效的cURL命令')
    return { skills, errors, warnings }
  }

  for (const cmd of commands) {
    const parsed = parseSingleCurl(cmd)

    if (!parsed) {
      warnings.push(`无法解析cURL命令: ${cmd.substring(0, 50)}...`)
      continue
    }

    const endpoint = extractEndpoint(parsed.url)
    const bodyParams = extractBodyParams(parsed.data)

    // 提取header参数（排除常见header）
    const headerParams: SkillParameter[] = []
    for (const [key, _value] of Object.entries(parsed.headers)) {
      const lowerKey = key.toLowerCase()
      if (!['content-type', 'accept', 'authorization', 'user-agent', 'host'].includes(lowerKey)) {
        headerParams.push({
          name: key,
          type: 'string',
          required: false,
          description: '',
          in: 'header',
        })
      }
    }

    // 从URL提取查询参数
    const queryParams: SkillParameter[] = []
    try {
      const url = new URL(parsed.url)
      url.searchParams.forEach((_, key) => {
        queryParams.push({
          name: key,
          type: 'string',
          required: false,
          description: '',
          in: 'query',
        })
      })
    } catch {
      // URL解析失败，忽略
    }

    skills.push({
      name: `${parsed.method} ${endpoint.split('?')[0]}`,
      description: '',
      category: null,
      api: {
        method: parsed.method,
        endpoint: endpoint.split('?')[0], // 移除query string
        headers: Object.keys(parsed.headers).length > 0 ? parsed.headers : undefined,
      },
      parameters: [...queryParams, ...headerParams, ...bodyParams],
      response: {
        successCodes: [200],
        keyFields: [],
      },
    })
  }

  return { skills, errors, warnings }
}
